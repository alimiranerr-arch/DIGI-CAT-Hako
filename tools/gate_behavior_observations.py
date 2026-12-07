#!/usr/bin/env python3
"""Gate behavior sequences before descriptive research-memory creation.

Only structurally clean sequences are accepted by default. Warnings and errors
are quarantined for human review; source observations are never rewritten.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path

try:
    from audit_behavior_observations import audit_behavior_sequences
except ImportError:  # Package-style import in tests or external callers.
    from tools.audit_behavior_observations import audit_behavior_sequences

INPUT_SCHEMA = "digicat-behavior-sequences-1.0"


def _fingerprint(value):
    canonical = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def gate_behavior_sequences(payload, minimum_score=90.0):
    if not isinstance(payload, dict) or payload.get("schema") != INPUT_SCHEMA:
        raise ValueError(f"input must be {INPUT_SCHEMA}")
    if not isinstance(payload.get("sequences"), list):
        raise ValueError("payload must contain a sequences list")
    if (not isinstance(minimum_score, (int, float)) or isinstance(minimum_score, bool)
            or not math.isfinite(minimum_score) or not 0 <= minimum_score <= 100):
        raise ValueError("minimum_score must be between 0 and 100")

    accepted, quarantined = [], []
    fingerprint_counts = {}
    fingerprints = []
    subject_intervals = {}
    source_owners = {}
    for index, sequence in enumerate(payload["sequences"]):
        fingerprint = _fingerprint(sequence)
        fingerprints.append(fingerprint)
        fingerprint_counts[fingerprint] = fingerprint_counts.get(fingerprint, 0) + 1
        if not isinstance(sequence, dict):
            continue
        subject = sequence.get("subject_id")
        events_for_sources = sequence.get("events", [])
        if isinstance(subject, str) and isinstance(events_for_sources, list):
            for event in events_for_sources:
                provenance = event.get("source_provenance") if isinstance(event, dict) else None
                frames = provenance.get("source_frames", []) if isinstance(provenance, dict) else []
                for frame in frames:
                    if not isinstance(frame, dict):
                        continue
                    dataset = frame.get("dataset_id", "")
                    video = frame.get("video_id") or frame.get("video_filename") or ""
                    record_id = frame.get("source_record_id")
                    frame_index = frame.get("frame_index")
                    if record_id is not None:
                        identity = (subject, dataset, "record", str(record_id))
                    elif video and isinstance(frame_index, int) and not isinstance(frame_index, bool):
                        identity = (subject, dataset, "frame", str(video), frame_index)
                    else:
                        continue
                    source_owners.setdefault(identity, set()).add(index)
        events = sequence.get("events")
        if not isinstance(subject, str) or not subject.strip() or not isinstance(events, list):
            continue
        times = [
            event.get("timestamp_seconds") for event in events
            if isinstance(event, dict)
            and isinstance(event.get("timestamp_seconds"), (int, float))
            and not isinstance(event.get("timestamp_seconds"), bool)
            and math.isfinite(event.get("timestamp_seconds"))
            and event.get("timestamp_seconds") >= 0
        ]
        if times:
            subject_intervals.setdefault(subject, []).append((min(times), max(times), index))

    overlapping_indices = set()
    for owners in source_owners.values():
        if len(owners) > 1:
            overlapping_indices.update(owners)
    for intervals in subject_intervals.values():
        intervals.sort()
        furthest_end = None
        furthest_index = None
        for start, end, index in intervals:
            if furthest_end is not None and start <= furthest_end:
                overlapping_indices.add(index)
                overlapping_indices.add(furthest_index)
            if furthest_end is None or end > furthest_end:
                furthest_end, furthest_index = end, index

    for index, sequence in enumerate(payload["sequences"]):
        one = {"schema": INPUT_SCHEMA, "sequences": [sequence]}
        try:
            audit = audit_behavior_sequences(one)
            issues = audit["issues"]
            errors = audit["summary"]["error_count"]
            warnings = audit["summary"]["warning_count"]
            # Transparent deterministic score: errors are severe; warnings reduce confidence.
            score = max(0.0, 100.0 - errors * 50.0 - warnings * 15.0)
            reasons = [item["code"] for item in issues]
            if index in overlapping_indices:
                warnings += 1
                reasons.append("overlapping_subject_time_ranges")
            if index in overlapping_indices:
                warnings += 1
                reasons.append("overlapping_source_records")
            if fingerprint_counts[fingerprints[index]] > 1:
                warnings += 1
                reasons.append("duplicate_sequence_in_batch")
            score = max(0.0, 100.0 - errors * 50.0 - warnings * 15.0)
            eligible = errors == 0 and score >= minimum_score
            record = {
                "sequence_index": index,
                "subject_id": sequence.get("subject_id") if isinstance(sequence, dict) else None,
                "quality_score": round(score, 2),
                "error_count": errors,
                "warning_count": warnings,
                "issue_codes": reasons,
                "sequence_fingerprint": _fingerprint(sequence)
            }
            if eligible:
                accepted.append((sequence, record))
            else:
                record["review_status"] = "quarantined_for_human_review"
                quarantined.append((sequence, record))
        except (ValueError, TypeError, AttributeError) as exc:
            quarantined.append((sequence, {
                "sequence_index": index, "subject_id": None, "quality_score": 0.0,
                "error_count": 1, "warning_count": 0,
                "issue_codes": ["audit_failed"], "detail": str(exc),
                "sequence_fingerprint": _fingerprint(sequence),
                "review_status": "quarantined_for_human_review"
            }))

    accepted_sequences = [item[0] for item in accepted]
    quarantined_records = [item[1] for item in quarantined]
    accepted_records = [item[1] for item in accepted]
    return {
        "schema": "digicat-observation-quality-gate-1.0",
        "policy": {
            "minimum_score": float(minimum_score),
            "score_formula": "max(0, 100 - 50*errors - 15*warnings)",
            "automatic_acceptance_requires_zero_errors": True,
            "warnings_require_review_below_threshold": True
        },
        "summary": {
            "input_sequence_count": len(payload["sequences"]),
            "accepted_sequence_count": len(accepted_sequences),
            "quarantined_sequence_count": len(quarantined_records)
        },
        "accepted_for_descriptive_memory": {
            "schema": INPUT_SCHEMA,
            "sequences": accepted_sequences
        },
        "accepted_records": accepted_records,
        "quarantined_records": quarantined_records,
        "limitations": [
            "A high score means structural checks passed; it does not prove biological truth.",
            "The default policy accepts only sequences with no audit warnings or errors.",
            "Quarantined sequences are preserved for human review and are not silently deleted.",
            "Time-overlap checks compare each subject's valid timestamp ranges; missing or invalid timestamps cannot be checked.",
            "Source overlap checks use stable source_record_id values or dataset/video/frame tuples; missing identifiers cannot be checked.",
            "Accepted sequences remain descriptive annotations, not evidence of emotion, intention, or neural state."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-quality-gate-report.json"))
    parser.add_argument("--minimum-score", type=float, default=90.0)
    parser.add_argument("--accepted-output", type=Path, default=None,
                        help="Optional JSON path for the accepted sequences only, ready for learn_behavior_patterns.py")
    args = parser.parse_args()
    report = gate_behavior_sequences(
        json.loads(args.input.read_text(encoding="utf-8")),
        minimum_score=args.minimum_score
    )
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if args.accepted_output is not None:
        args.accepted_output.write_text(json.dumps(report["accepted_for_descriptive_memory"], ensure_ascii=False, indent=2), encoding="utf-8")
    print("Accepted: {} | Quarantined: {} -> {}".format(
        report["summary"]["accepted_sequence_count"],
        report["summary"]["quarantined_sequence_count"], args.output))


if __name__ == "__main__":
    main()
