#!/usr/bin/env python3
"""Calculate inter-annotator reliability from source-linked DIGI-CAT annotations."""
from __future__ import annotations
import argparse
import itertools
import json
import math
from collections import Counter, defaultdict
from pathlib import Path


def _identity(record):
    subject = record.get("subject_id")
    dataset = record.get("dataset_id", "")
    scope = record.get("event_scope", "behavior")
    if not isinstance(subject, str) or not subject.strip():
        return None
    source_id = record.get("source_record_id")
    video = record.get("video_id") or record.get("video_filename")
    frame = record.get("frame_index")
    if isinstance(source_id, str) and source_id.strip():
        source = ("record", source_id)
    elif isinstance(video, str) and video.strip() and isinstance(frame, int) and not isinstance(frame, bool) and frame >= 0:
        source = ("frame", video, frame)
    else:
        return None
    return (subject, str(dataset), str(scope), *source)


def _kappa(observed, expected):
    if math.isclose(1.0 - expected, 0.0, abs_tol=1e-12):
        return None
    return (observed - expected) / (1.0 - expected)


def _cohen_pair(left_id, right_id, left_labels, right_labels):
    shared = sorted(set(left_labels) & set(right_labels))
    n = len(shared)
    if not n:
        return None
    categories = set(left_labels.values()) | set(right_labels.values())
    observed = sum(left_labels[key] == right_labels[key] for key in shared) / n
    left_counts, right_counts = Counter(left_labels[k] for k in shared), Counter(right_labels[k] for k in shared)
    expected = sum((left_counts[c] / n) * (right_counts[c] / n) for c in categories)
    value = _kappa(observed, expected)
    return {
        "annotator_pair": [left_id, right_id], "item_count": n,
        "observed_agreement": round(observed, 6),
        "expected_agreement": round(expected, 6),
        "cohens_kappa": None if value is None else round(value, 6),
        "status": "undefined_expected_agreement_is_one" if value is None else "computed"
    }


def _fleiss(groups):
    if not groups:
        return {"status": "not_computable", "reason": "no balanced multi-annotator groups"}
    sizes = {len(item) for item in groups}
    if len(sizes) != 1:
        return {"status": "not_computable", "reason": "Fleiss kappa requires the same number of ratings per item"}
    n_raters = next(iter(sizes))
    if n_raters < 2:
        return {"status": "not_computable", "reason": "at least two ratings per item are required"}
    categories = sorted({label for item in groups for label in item.values()})
    total = Counter()
    observed_items = []
    for item in groups:
        counts = Counter(item.values())
        total.update(counts)
        observed_items.append((sum(v * v for v in counts.values()) - n_raters) / (n_raters * (n_raters - 1)))
    p_bar = sum(observed_items) / len(observed_items)
    total_n = len(groups) * n_raters
    proportions = {c: total[c] / total_n for c in categories}
    p_e = sum(v * v for v in proportions.values())
    value = _kappa(p_bar, p_e)
    return {
        "status": "undefined_expected_agreement_is_one" if value is None else "computed",
        "item_count": len(groups), "ratings_per_item": n_raters,
        "category_proportions": {k: round(v, 6) for k, v in proportions.items()},
        "mean_observed_agreement": round(p_bar, 6),
        "expected_agreement": round(p_e, 6),
        "fleiss_kappa": None if value is None else round(value, 6)
    }


def measure_annotation_reliability(payload):
    if not isinstance(payload, dict) or payload.get("schema") != "digicat-annotation-records-1.0":
        raise ValueError("input must be digicat-annotation-records-1.0")
    records = payload.get("records")
    if not isinstance(records, list):
        raise ValueError("payload must contain a records list")
    grouped, issues = defaultdict(dict), []
    skipped = 0
    for index, record in enumerate(records):
        if not isinstance(record, dict):
            issues.append({"code": "invalid_record", "record_index": index})
            skipped += 1
            continue
        key, annotator, label = _identity(record), record.get("annotator_id"), record.get("behavior_label")
        if key is None or not isinstance(annotator, str) or not annotator.strip() or not isinstance(label, str) or not label.strip():
            issues.append({"code": "missing_identity_annotator_or_label", "record_index": index})
            skipped += 1
            continue
        if annotator in grouped[key]:
            issues.append({"code": "duplicate_annotator_rating", "record_index": index})
            skipped += 1
            continue
        grouped[key][annotator] = label
    duplicate_keys = {key for issue in issues if issue["code"] == "duplicate_annotator_rating" for key in []}
    # Exclude an entire source group if one annotator supplied duplicate ratings for it.
    invalid_groups = set()
    for index, record in enumerate(records):
        if not isinstance(record, dict):
            continue
        key = _identity(record)
        annotator = record.get("annotator_id")
        label = record.get("behavior_label")
        if key is not None and isinstance(annotator, str) and annotator.strip() and isinstance(label, str) and label.strip():
            # A duplicate is identified from the issue index recorded during ingestion.
            if any(issue.get("record_index") == index and issue.get("code") == "duplicate_annotator_rating" for issue in issues):
                invalid_groups.add(key)
    multi = [ratings for key, ratings in grouped.items() if len(ratings) >= 2 and key not in invalid_groups]
    annotators = sorted({name for ratings in multi for name in ratings})
    pairwise = []
    for left, right in itertools.combinations(annotators, 2):
        left_map = {i: g[left] for i, g in enumerate(multi) if left in g}
        right_map = {i: g[right] for i, g in enumerate(multi) if right in g}
        result = _cohen_pair(left, right, left_map, right_map)
        if result is not None:
            pairwise.append(result)
    balanced = [g for g in multi if set(g) == set(annotators)]
    fleiss = _fleiss(balanced) if len(annotators) >= 2 else {
        "status": "not_computable", "reason": "at least two distinct annotators are required"}
    return {
        "schema": "digicat-annotation-reliability-1.0",
        "summary": {
            "input_record_count": len(records), "source_group_count": len(grouped),
            "multi_annotator_group_count": len(multi), "distinct_annotator_count": len(annotators),
            "skipped_record_count": skipped, "pairwise_cohen_result_count": len(pairwise)
        },
        "pairwise_cohen_kappa": pairwise, "fleiss_kappa": fleiss, "issues": issues,
        "limitations": [
            "Kappa measures inter-annotator consistency beyond chance under statistical assumptions; it does not measure biological truth.",
            "Cohen results use only source items rated by both members of each pair.",
            "Fleiss kappa uses only items rated by the same complete set of distinct annotators with equal ratings per item.",
            "Items with duplicate ratings from one annotator are excluded and reported.",
            "Small or unrepresentative samples, label imbalance, shared annotator bias, ambiguous footage, and dataset selection can strongly affect results.",
            "No label is selected, corrected, or promoted to ground truth."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-annotation-reliability.json"))
    args = parser.parse_args()
    result = measure_annotation_reliability(json.loads(args.input.read_text(encoding="utf-8")))
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Cohen pairs: {} | Fleiss: {} -> {}".format(len(result["pairwise_cohen_kappa"]), result["fleiss_kappa"]["status"], args.output))


if __name__ == "__main__":
    main()
