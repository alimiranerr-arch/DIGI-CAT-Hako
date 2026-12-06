#!/usr/bin/env python3
"""Audit normalized DIGI-CAT pose tracks without guessing or changing cat identities."""
from __future__ import annotations
import argparse, json, math
from collections import defaultdict
from pathlib import Path


def center(record):
    points = record.get("keypoints") or {}
    names = ("neck", "left_shoulder", "right_shoulder", "left_hip", "right_hip")
    usable = [p for n in names if (p := points.get(n)) and
              isinstance(p.get("x"), (int, float)) and isinstance(p.get("y"), (int, float))]
    if not usable:
        usable = [p for p in points.values() if p and
                  isinstance(p.get("x"), (int, float)) and isinstance(p.get("y"), (int, float))]
    if not usable:
        return None
    return (sum(float(p["x"]) for p in usable) / len(usable),
            sum(float(p["y"]) for p in usable) / len(usable))


def audit_tracks(payload, max_displacement=0.35):
    if not math.isfinite(max_displacement) or not 0 < max_displacement <= math.sqrt(2):
        raise ValueError("max_displacement must be in (0, sqrt(2)]")
    records = payload.get("records")
    if not isinstance(records, list):
        raise ValueError("payload must contain a records list")
    grouped = defaultdict(list)
    seen = set()
    issues = []
    for index, record in enumerate(records):
        subject = str(record.get("subject_id", "unknown"))
        frame = record.get("frame_index")
        timestamp = record.get("timestamp_seconds")
        identity = (subject, frame if frame is not None else timestamp)
        if identity[1] is not None and identity in seen:
            issues.append({"type": "duplicate_subject_frame", "subject_id": subject,
                           "frame_or_timestamp": identity[1], "record_id": record.get("record_id")})
        seen.add(identity)
        if frame is not None:
            order = ("frame", float(frame))
        elif timestamp is not None and math.isfinite(float(timestamp)):
            order = ("time", float(timestamp))
        else:
            order = ("input", float(index))
        grouped[subject].append((order, index, record, center(record)))
    summaries = []
    for subject, items in sorted(grouped.items()):
        items.sort(key=lambda item: (item[0][0], item[0][1], item[1]))
        jumps = 0
        previous = None
        for _, _, record, point in items:
            if previous is not None and point is not None and previous[1] is not None:
                distance = math.hypot(point[0] - previous[1][0], point[1] - previous[1][1])
                if distance > max_displacement:
                    jumps += 1
                    issues.append({"type": "possible_track_jump", "subject_id": subject,
                                   "from_record_id": previous[0], "to_record_id": record.get("record_id"),
                                   "normalized_center_displacement": round(distance, 6)})
            previous = (record.get("record_id"), point)
        summaries.append({"subject_id": subject, "record_count": len(items), "possible_track_jumps": jumps})
    return {"schema": "digicat-pose-track-audit-1.0", "subject_count": len(grouped),
            "record_count": len(records), "issue_count": len(issues), "issues": issues,
            "tracks": summaries,
            "limitations": [
                "This audit does not identify cats or repair tracking IDs.",
                "A large 2D displacement may be real movement, camera motion, a cut, or an identity switch.",
                "A clean audit does not prove identity continuity; visual inspection or a validated tracker is still needed.",
                "Pose coordinates do not establish emotion, intention, or neural activity."
            ]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-track-audit.json"))
    parser.add_argument("--max-displacement", type=float, default=0.35)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    result = audit_tracks(payload, args.max_displacement)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Audited {result['record_count']} records / {result['subject_count']} subjects; "
          f"{result['issue_count']} issues -> {args.output}")


if __name__ == "__main__":
    main()
