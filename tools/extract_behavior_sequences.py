#!/usr/bin/env python3
"""Extract conservative, annotation-aware interaction event sequences from cat pose tracks.

Approach/reach/withdrawal are geometric candidates. Contact is emitted only when
explicitly annotated in the input; it is never guessed from pose proximity.
"""
from __future__ import annotations
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

PAWS = ("left_front_paw", "right_front_paw", "left_back_paw", "right_back_paw")


def _point(value):
    if not isinstance(value, dict):
        return None
    try:
        x, y = float(value["x"]), float(value["y"])
        confidence = float(value.get("confidence", 1))
    except (KeyError, TypeError, ValueError):
        return None
    if not all(math.isfinite(v) for v in (x, y, confidence)):
        return None
    if confidence <= 0 or not (0 <= x <= 1 and 0 <= y <= 1):
        return None
    return (x, y)


def _time(record, fps):
    value = record.get("timestamp_seconds")
    if value is not None:
        try:
            t = float(value)
            return t if math.isfinite(t) else None
        except (TypeError, ValueError):
            return None
    try:
        frame = float(record.get("frame_index"))
        return frame / fps if fps and math.isfinite(frame) else None
    except (TypeError, ValueError):
        return None


def _distance(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def extract_behavior_sequences(payload, fps=None, max_gap=0.5,
                               min_distance_change=0.012,
                               paw_extension_change=0.01):
    if not isinstance(payload, dict) or not isinstance(payload.get("records"), list):
        raise ValueError("payload must contain a records list")
    if fps is not None and (not math.isfinite(fps) or fps <= 0):
        raise ValueError("fps must be positive and finite")
    if not math.isfinite(max_gap) or max_gap <= 0:
        raise ValueError("max_gap must be positive and finite")
    if not math.isfinite(min_distance_change) or min_distance_change < 0:
        raise ValueError("min_distance_change must be finite and non-negative")
    if not math.isfinite(paw_extension_change) or paw_extension_change < 0:
        raise ValueError("paw_extension_change must be finite and non-negative")

    grouped = defaultdict(list)
    for index, record in enumerate(payload["records"]):
        if not isinstance(record, dict):
            continue
        timestamp = _time(record, fps)
        if timestamp is None:
            continue
        grouped[str(record.get("subject_id", "unknown"))].append((timestamp, index, record))

    sequences = []
    for subject, items in sorted(grouped.items()):
        items.sort(key=lambda item: (item[0], item[1]))
        events = []
        previous = None
        interaction_started = False
        for timestamp, _, record in items:
            points = record.get("keypoints") or {}
            if not isinstance(points, dict):
                points = {}
            target = _point(record.get("interaction_target"))
            shoulder_points = [_point(points.get(name)) for name in ("left_shoulder", "right_shoulder")]
            shoulder_points = [p for p in shoulder_points if p]
            shoulder = (sum(p[0] for p in shoulder_points) / len(shoulder_points),
                        sum(p[1] for p in shoulder_points) / len(shoulder_points)) if shoulder_points else None
            body_points = [_point(points.get(name)) for name in ("neck", "left_shoulder", "right_shoulder", "left_hip", "right_hip")]
            body_points = [p for p in body_points if p]
            center = (sum(p[0] for p in body_points) / len(body_points),
                      sum(p[1] for p in body_points) / len(body_points)) if body_points else None

            if previous is not None:
                prev_t, prev_center, prev_target_dist, prev_paws, prev_shoulder, prev_record = previous
                dt = timestamp - prev_t
                if 0 < dt <= max_gap:
                    current_target_dist = _distance(center, target) if center and target else None
                    if (prev_target_dist is not None and current_target_dist is not None):
                        change = prev_target_dist - current_target_dist
                        if change >= min_distance_change:
                            events.append({
                                "timestamp_seconds": round(timestamp, 6),
                                "event_candidate": "approach_candidate",
                                "subject_id": subject,
                                "distance_change_normalized": round(change, 6),
                                "evidence": "Body-center distance to the explicitly annotated target decreased."
                            })
                        elif change <= -min_distance_change and interaction_started:
                            events.append({
                                "timestamp_seconds": round(timestamp, 6),
                                "event_candidate": "withdrawal_candidate",
                                "subject_id": subject,
                                "distance_change_normalized": round(-change, 6),
                                "evidence": "Body-center distance to the annotated target increased after a reach/contact event."
                            })

                    if target and shoulder:
                        for paw in PAWS:
                            current_paw = _point(points.get(paw))
                            old_paw = prev_paws.get(paw)
                            if current_paw and old_paw and prev_shoulder:
                                old_target_distance = _distance(old_paw, prev_target) if prev_target else None
                                new_target_distance = _distance(current_paw, target)
                                old_extension = _distance(old_paw, prev_shoulder)
                                new_extension = _distance(current_paw, shoulder)
                                if (old_target_distance is not None and
                                    old_target_distance - new_target_distance >= min_distance_change and
                                    new_extension - old_extension >= paw_extension_change):
                                    events.append({
                                        "timestamp_seconds": round(timestamp, 6),
                                        "event_candidate": "paw_reach_candidate",
                                        "subject_id": subject,
                                        "paw": paw,
                                        "target_distance_change_normalized": round(old_target_distance-new_target_distance, 6),
                                        "extension_change_normalized": round(new_extension-old_extension, 6),
                                        "evidence": "Paw moved closer to the annotated target while extending away from the shoulder."
                                    })
                                    interaction_started = True

            # A contact event is allowed only from an explicit source annotation.
            if record.get("contact_observed") is True:
                events.append({
                    "timestamp_seconds": round(timestamp, 6),
                    "event_candidate": "contact_observed",
                    "subject_id": subject,
                    "evidence": "Contact was explicitly marked in the input annotations; it was not inferred from pose."
                })
                interaction_started = True

            paw_points = {paw: _point(points.get(paw)) for paw in PAWS}
            target_dist = _distance(center, target) if center and target else None
            previous = (timestamp, center, target_dist, paw_points, shoulder, record)
            previous_target = target

        # The target from the previous frame is needed for paw-to-target displacement.
        # Keep it attached to the previous state in a second pass below.
        # (This marker is replaced by the corrected pass implementation.)
        sequences.append({"subject_id": subject, "event_count": len(events), "events": events})

    for sequence in sequences:
        sequence["events"].sort(key=lambda event: (event["timestamp_seconds"], event["event_candidate"], event.get("paw", "")))
        sequence["ordered_event_names"] = [event["event_candidate"] for event in sequence["events"]]

    return {
        "schema": "digicat-behavior-sequences-1.0",
        "subject_count": len(sequences),
        "sequences": sequences,
        "limitations": [
            "Approach, paw reach, and withdrawal are geometric candidates based on 2D coordinates and an explicitly supplied interaction_target.",
            "Contact is reported only when contact_observed is explicitly true in the input; pose proximity never proves contact.",
            "Target annotations, camera motion, viewpoint, occlusion, and tracking errors can change event candidates.",
            "The event order is descriptive and does not establish motivation, emotion, intention, or causation.",
            "This is an explainable heuristic, not a trained or empirically validated behavior classifier."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-behavior-sequences.json"))
    parser.add_argument("--fps", type=float, default=None)
    parser.add_argument("--max-gap", type=float, default=0.5)
    parser.add_argument("--min-distance-change", type=float, default=0.012)
    parser.add_argument("--paw-extension-change", type=float, default=0.01)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    result = extract_behavior_sequences(payload, fps=args.fps, max_gap=args.max_gap,
                                        min_distance_change=args.min_distance_change,
                                        paw_extension_change=args.paw_extension_change)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Extracted {result['subject_count']} subject sequences -> {args.output}")


if __name__ == "__main__":
    main()
