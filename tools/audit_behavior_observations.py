#!/usr/bin/env python3
"""Audit observed cat-behavior sequences for structural and annotation-quality issues.

This tool reports data-quality signals; it does not decide whether an annotation
is biologically true and never silently repairs or deletes source observations.
"""
from __future__ import annotations
import argparse
import json
import math
from collections import Counter
from pathlib import Path

ALLOWED_EVENTS = {
    "approach_candidate", "paw_reach_candidate", "contact_observed",
    "withdrawal_candidate"
}


def audit_behavior_sequences(payload):
    if not isinstance(payload, dict) or payload.get("schema") != "digicat-behavior-sequences-1.0":
        raise ValueError("input must be digicat-behavior-sequences-1.0")
    sequences = payload.get("sequences")
    if not isinstance(sequences, list):
        raise ValueError("payload must contain a sequences list")

    issues = []
    subject_metrics = []
    seen_subjects = set()
    total_events = 0
    valid_events = 0
    event_counts = Counter()

    def issue(severity, code, subject, event_index, detail):
        issues.append({
            "severity": severity, "code": code, "subject_id": subject,
            "event_index": event_index, "detail": detail
        })

    for sequence_index, sequence in enumerate(sequences):
        if not isinstance(sequence, dict):
            issue("error", "invalid_sequence", None, None,
                  f"Sequence at index {sequence_index} is not an object.")
            continue
        subject = sequence.get("subject_id")
        if not isinstance(subject, str) or not subject.strip():
            subject = f"unknown_at_index_{sequence_index}"
            issue("error", "missing_subject_id", subject, None,
                  "Sequence has no non-empty subject_id.")
        if subject in seen_subjects:
            issue("warning", "duplicate_subject_sequence", subject, None,
                  "More than one sequence uses this subject_id; confirm this is intentional.")
        seen_subjects.add(subject)

        events = sequence.get("events")
        if not isinstance(events, list):
            issue("error", "invalid_events_list", subject, None,
                  "Sequence events must be a list.")
            continue

        if not events:
            issue("warning", "empty_event_sequence", subject, None,
                  "Sequence contains no events; it cannot contribute observed transitions.")

        last_time = None
        seen_at_time = set()
        local_counts = Counter()
        local_valid = 0
        for event_index, event in enumerate(events):
            total_events += 1
            if not isinstance(event, dict):
                issue("error", "invalid_event", subject, event_index,
                      "Event is not an object.")
                continue
            name = event.get("event_candidate")
            if not isinstance(name, str) or not name:
                issue("error", "missing_event_label", subject, event_index,
                      "Event has no non-empty event_candidate.")
            elif name not in ALLOWED_EVENTS:
                issue("warning", "unknown_event_label", subject, event_index,
                      f"Unrecognized event label: {name}.")
            else:
                event_counts[name] += 1
                local_counts[name] += 1

            timestamp = event.get("timestamp_seconds")
            if not isinstance(timestamp, (int, float)) or isinstance(timestamp, bool) or not math.isfinite(timestamp):
                issue("error", "invalid_timestamp", subject, event_index,
                      "timestamp_seconds must be a finite number.")
            else:
                timestamp = float(timestamp)
                if timestamp < 0:
                    issue("error", "negative_timestamp", subject, event_index,
                          "timestamp_seconds cannot be negative.")
                if last_time is not None and timestamp < last_time:
                    issue("warning", "non_monotonic_timestamp", subject, event_index,
                          "Event timestamps move backwards; sort/order should be reviewed.")
                key = (timestamp, name)
                if key in seen_at_time:
                    issue("warning", "duplicate_event_at_timestamp", subject, event_index,
                          "Same event label appears more than once at the same timestamp.")
                seen_at_time.add(key)
                last_time = timestamp if last_time is None else max(last_time, timestamp)

            evidence = event.get("evidence")
            if not isinstance(evidence, str) or not evidence.strip():
                issue("warning", "missing_evidence_note", subject, event_index,
                      "Event has no explanatory evidence note.")
            if event.get("subject_id") not in (None, subject):
                issue("error", "subject_id_mismatch", subject, event_index,
                      "Event subject_id differs from its containing sequence.")

            if name in ALLOWED_EVENTS and isinstance(timestamp, (int, float)) and not isinstance(timestamp, bool) and math.isfinite(timestamp) and timestamp >= 0:
                local_valid += 1
                valid_events += 1

        declared_count = sequence.get("event_count")
        if declared_count is not None and declared_count != len(events):
            issue("warning", "event_count_mismatch", subject, None,
                  f"event_count says {declared_count}, but events contains {len(events)} entries.")
        declared_names = sequence.get("ordered_event_names")
        if declared_names is not None:
            actual_names = [e.get("event_candidate") for e in events if isinstance(e, dict)]
            if declared_names != actual_names:
                issue("warning", "ordered_names_mismatch", subject, None,
                      "ordered_event_names does not match the event list.")
        subject_metrics.append({
            "subject_id": subject, "event_count": len(events),
            "valid_event_count": local_valid,
            "event_counts": dict(sorted(local_counts.items()))
        })

    errors = sum(item["severity"] == "error" for item in issues)
    warnings = sum(item["severity"] == "warning" for item in issues)
    quality = "needs_review" if errors or warnings else "structurally_clean"
    return {
        "schema": "digicat-behavior-quality-audit-1.0",
        "quality_status": quality,
        "summary": {
            "subject_count": len(subject_metrics),
            "event_count": total_events,
            "valid_event_count": valid_events,
            "error_count": errors,
            "warning_count": warnings,
            "valid_event_ratio": round(valid_events / total_events, 6) if total_events else None,
            "event_counts": dict(sorted(event_counts.items()))
        },
        "subjects": subject_metrics,
        "issues": issues,
        "limitations": [
            "A structurally clean report does not prove that an event annotation is biologically correct.",
            "The audit checks format, timestamps, labels, evidence notes, and internal consistency only.",
            "Warnings require human review; source data is never silently modified.",
            "Camera movement, occlusion, viewpoint, tracking errors, and annotator disagreement remain possible."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-behavior-quality-audit.json"))
    args = parser.parse_args()
    report = audit_behavior_sequences(json.loads(args.input.read_text(encoding="utf-8")))
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Quality status: {report['quality_status']} | errors: {report['summary']['error_count']} | warnings: {report['summary']['warning_count']} -> {args.output}")


if __name__ == "__main__":
    main()
