#!/usr/bin/env python3
"""Attach traceable source-frame provenance to DIGI-CAT behavior events."""
from __future__ import annotations
import argparse
import copy
import json
import math
from pathlib import Path

SEQUENCE_SCHEMA = "digicat-behavior-sequences-1.0"
PROVENANCE_FIELDS = (
    "dataset_id", "dataset_version", "source_record_id", "video_id",
    "video_filename", "frame_index", "source_url", "license",
    "annotation_method", "annotator_id", "annotation_confidence",
    "pose_mean_confidence",
)


def _timestamp(record, fps):
    value = record.get("timestamp_seconds")
    if value is not None:
        try:
            number = float(value)
            return number if math.isfinite(number) and number >= 0 else None
        except (TypeError, ValueError):
            return None
    frame = record.get("frame_index")
    if fps is None or frame is None:
        return None
    try:
        number = float(frame) / fps
        return number if math.isfinite(number) and number >= 0 else None
    except (TypeError, ValueError):
        return None


def _frame_metadata(record):
    metadata = {}
    for field in PROVENANCE_FIELDS:
        value = record.get(field)
        if value is None:
            continue
        if field in ("annotation_confidence", "pose_mean_confidence"):
            if (isinstance(value, bool) or not isinstance(value, (int, float))
                    or not math.isfinite(value) or not 0 <= value <= 1):
                continue
            metadata[field] = float(value)
        elif field == "frame_index":
            if isinstance(value, bool) or not isinstance(value, int) or value < 0:
                continue
            metadata[field] = value
        elif isinstance(value, (str, int)) and not isinstance(value, bool):
            metadata[field] = value
    return metadata


def attach_observation_provenance(sequences_payload, records_payload, fps=None,
                                  max_gap=0.5, tolerance=0.00001):
    if not isinstance(sequences_payload, dict) or sequences_payload.get("schema") != SEQUENCE_SCHEMA:
        raise ValueError(f"sequences input must be {SEQUENCE_SCHEMA}")
    if not isinstance(sequences_payload.get("sequences"), list):
        raise ValueError("sequences input must contain a sequences list")
    if not isinstance(records_payload, dict) or not isinstance(records_payload.get("records"), list):
        raise ValueError("records input must contain a records list")
    if fps is not None and (isinstance(fps, bool) or not math.isfinite(fps) or fps <= 0):
        raise ValueError("fps must be positive and finite")
    if not math.isfinite(max_gap) or max_gap <= 0:
        raise ValueError("max_gap must be positive and finite")
    if not math.isfinite(tolerance) or tolerance < 0:
        raise ValueError("tolerance must be finite and non-negative")

    by_subject = {}
    for record in records_payload["records"]:
        if not isinstance(record, dict):
            continue
        subject = record.get("subject_id")
        timestamp = _timestamp(record, fps)
        if not isinstance(subject, str) or not subject.strip() or timestamp is None:
            continue
        by_subject.setdefault(subject, []).append((timestamp, record))
    for items in by_subject.values():
        items.sort(key=lambda item: item[0])

    result = copy.deepcopy(sequences_payload)
    linked = missing = 0
    for sequence in result["sequences"]:
        if not isinstance(sequence, dict) or not isinstance(sequence.get("events"), list):
            continue
        subject = sequence.get("subject_id")
        items = by_subject.get(subject, [])
        for event in sequence["events"]:
            if not isinstance(event, dict):
                continue
            try:
                event_time = float(event["timestamp_seconds"])
            except (KeyError, TypeError, ValueError):
                event["source_provenance"] = {"status": "missing", "source_frames": []}
                missing += 1
                continue
            if not math.isfinite(event_time):
                event["source_provenance"] = {"status": "missing", "source_frames": []}
                missing += 1
                continue

            matches = [(t, record) for t, record in items if abs(t - event_time) <= tolerance]
            frames = []
            if matches:
                current_time, current_record = matches[-1]
                if event.get("event_candidate") != "contact_observed":
                    previous = [(t, record) for t, record in items
                                if t < current_time and current_time - t <= max_gap]
                    if previous:
                        frames.append(_frame_metadata(previous[-1][1]))
                frames.append(_frame_metadata(current_record))
            unique, seen = [], set()
            for frame in frames:
                if not frame:
                    continue
                key = json.dumps(frame, sort_keys=True, ensure_ascii=False)
                if key not in seen:
                    seen.add(key)
                    unique.append(frame)
            status = "linked" if unique else "missing"
            event["source_provenance"] = {
                "status": status,
                "source_frames": unique,
                "confidence_note": (
                    "annotation_confidence is source-supplied annotation confidence; "
                    "pose_mean_confidence is a keypoint/model score. Neither proves biological correctness."
                )
            }
            if status == "linked":
                linked += 1
            else:
                missing += 1

    result["provenance_summary"] = {
        "schema": "digicat-source-provenance-summary-1.0",
        "linked_event_count": linked,
        "missing_provenance_event_count": missing,
        "source_record_count": sum(len(items) for items in by_subject.values()),
        "matching_tolerance_seconds": tolerance,
        "limitations": [
            "Links use subject_id and timestamp; duplicate timestamps may link to the last matching source record.",
            "Missing source metadata is reported, never fabricated.",
            "A provenance link identifies source material; it does not validate the behavior label.",
            "Dataset access, attribution, and license conditions must be checked before reuse or redistribution."
        ]
    }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sequences", type=Path)
    parser.add_argument("records", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-provenance-sequences.json"))
    parser.add_argument("--fps", type=float, default=None)
    parser.add_argument("--max-gap", type=float, default=0.5)
    parser.add_argument("--tolerance", type=float, default=0.00001)
    args = parser.parse_args()
    result = attach_observation_provenance(
        json.loads(args.sequences.read_text(encoding="utf-8")),
        json.loads(args.records.read_text(encoding="utf-8")),
        fps=args.fps, max_gap=args.max_gap, tolerance=args.tolerance
    )
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    summary = result["provenance_summary"]
    print("Linked: {} | missing: {} -> {}".format(
        summary["linked_event_count"], summary["missing_provenance_event_count"], args.output))


if __name__ == "__main__":
    main()
