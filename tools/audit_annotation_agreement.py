#!/usr/bin/env python3
"""Compare independent behavior annotations for the same source event."""
from __future__ import annotations
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path


def _source_key(record):
    subject = record.get("subject_id")
    dataset = record.get("dataset_id", "")
    event_scope = record.get("event_scope", "behavior")
    source_record_id = record.get("source_record_id")
    video = record.get("video_id") or record.get("video_filename")
    frame = record.get("frame_index")
    if not isinstance(subject, str) or not subject.strip():
        return None
    if source_record_id is not None:
        identity = ("record", str(source_record_id))
    elif isinstance(video, str) and video and isinstance(frame, int) and not isinstance(frame, bool) and frame >= 0:
        identity = ("frame", video, frame)
    else:
        return None
    return (subject, str(dataset), str(event_scope), *identity)


def audit_annotation_agreement(payload):
    if not isinstance(payload, dict) or payload.get("schema") != "digicat-annotation-records-1.0":
        raise ValueError("input must be digicat-annotation-records-1.0")
    records = payload.get("records")
    if not isinstance(records, list):
        raise ValueError("payload must contain a records list")

    groups = defaultdict(list)
    issues = []
    unmatchable = 0
    for index, record in enumerate(records):
        if not isinstance(record, dict):
            issues.append({"code": "invalid_record", "record_index": index})
            continue
        key = _source_key(record)
        annotator = record.get("annotator_id")
        label = record.get("behavior_label")
        if key is None:
            unmatchable += 1
            issues.append({"code": "missing_source_identity", "record_index": index})
            continue
        if not isinstance(annotator, str) or not annotator.strip():
            issues.append({"code": "missing_annotator_id", "record_index": index})
            continue
        if not isinstance(label, str) or not label.strip():
            issues.append({"code": "missing_behavior_label", "record_index": index})
            continue
        confidence = record.get("annotation_confidence")
        if confidence is not None and (
            isinstance(confidence, bool) or not isinstance(confidence, (int, float))
            or not math.isfinite(confidence) or not 0 <= confidence <= 1
        ):
            issues.append({"code": "invalid_annotation_confidence", "record_index": index})
            confidence = None
        groups[key].append({
            "record_index": index, "annotator_id": annotator,
            "behavior_label": label, "annotation_confidence": confidence
        })

    comparisons = []
    disagreement_count = 0
    agreement_count = 0
    duplicate_annotator_count = 0
    for key, annotations in sorted(groups.items(), key=lambda item: repr(item[0])):
        by_annotator = defaultdict(list)
        for annotation in annotations:
            by_annotator[annotation["annotator_id"]].append(annotation)
        duplicate_ids = sorted(name for name, items in by_annotator.items() if len(items) > 1)
        duplicate_annotator_count += len(duplicate_ids)
        labels = sorted({item["behavior_label"] for item in annotations})
        distinct_annotators = len(by_annotator)
        comparable = len(duplicate_ids) == 0 and distinct_annotators >= 2
        if comparable:
            if len(labels) == 1:
                agreement_count += 1
                status = "agreement"
            else:
                disagreement_count += 1
                status = "disagreement_requires_human_review"
        elif duplicate_ids:
            status = "duplicate_annotation_by_same_annotator"
        else:
            status = "single_annotator_only"
        comparisons.append({
            "source_identity": {
                "subject_id": key[0], "dataset_id": key[1],
                "event_scope": key[2],
                "source_identity_type": key[3],
                "source_identity_value": list(key[4:]) if key[3] == "frame" else key[4]
            },
            "annotation_count": len(annotations),
            "distinct_annotator_count": distinct_annotators,
            "labels": labels,
            "annotations": annotations,
            "duplicate_annotator_ids": duplicate_ids,
            "status": status
        })

    comparable_count = agreement_count + disagreement_count
    return {
        "schema": "digicat-annotation-agreement-audit-1.0",
        "summary": {
            "input_record_count": len(records),
            "source_group_count": len(comparisons),
            "comparable_group_count": comparable_count,
            "agreement_group_count": agreement_count,
            "disagreement_group_count": disagreement_count,
            "duplicate_annotator_group_count": duplicate_annotator_count,
            "unmatchable_record_count": unmatchable,
            "agreement_ratio": round(agreement_count / comparable_count, 6) if comparable_count else None
        },
        "comparisons": comparisons,
        "issues": issues,
        "limitations": [
            "Annotations are compared only when subject, dataset, event scope, and a stable source record or video-frame identity match.",
            "Different labels are flagged for human review; no majority label is declared biologically correct.",
            "Agreement is not proof of truth; annotators may share the same bias or source ambiguity.",
            "Confidence values are reported as supplied and are not treated as calibrated probabilities.",
            "Records without stable source identity, annotator ID, or label cannot support an independent comparison."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-annotation-agreement-audit.json"))
    args = parser.parse_args()
    report = audit_annotation_agreement(json.loads(args.input.read_text(encoding="utf-8")))
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    summary = report["summary"]
    print("Agreement: {} | disagreement: {} | issues: {} -> {}".format(
        summary["agreement_group_count"], summary["disagreement_group_count"],
        len(report["issues"]), args.output))


if __name__ == "__main__":
    main()
