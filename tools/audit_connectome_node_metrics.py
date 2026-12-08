#!/usr/bin/env python3
"""Validate published feline connectome node metrics without inventing edge weights.

Accepted input:
  JSON schema: digicat-connectome-node-metrics-1.0
  CSV columns: region_id,label,lobar_parcellation,betweenness_centrality,degree,clustering_coefficient,strength

This validates node-level summary metrics only. It does not reconstruct a pairwise
adjacency matrix or perform biological validation.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
from pathlib import Path
from typing import Any

SCHEMA = "digicat-connectome-node-metrics-1.0"
REPORT_SCHEMA = "digicat-connectome-node-metrics-audit-1.0"
SOURCE_ID = "johnson-2020-feline-dti-connectome"
NUMERIC_FIELDS = (
    "betweenness_centrality",
    "degree",
    "clustering_coefficient",
    "strength",
)
REQUIRED_FIELDS = (
    "region_id",
    "label",
    "lobar_parcellation",
    *NUMERIC_FIELDS,
)


def _number(value: Any, field: str, row_number: int, errors: list[dict[str, Any]]) -> float | None:
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        errors.append({
            "code": "invalid_numeric_value",
            "row": row_number,
            "field": field,
            "message": f"{field} must be numeric.",
        })
        return None
    if not math.isfinite(parsed):
        errors.append({
            "code": "non_finite_value",
            "row": row_number,
            "field": field,
            "message": f"{field} must be finite.",
        })
        return None
    return parsed


def _validate_rows(
    rows: Any,
    source_id: Any,
    expected_rows: int | None,
) -> dict[str, Any]:
    errors: list[dict[str, Any]] = []
    warnings: list[dict[str, Any]] = []

    if source_id != SOURCE_ID:
        errors.append({
            "code": "source_provenance_mismatch",
            "message": f"source_id must be {SOURCE_ID}.",
        })
    if not isinstance(rows, list):
        rows = []
        errors.append({
            "code": "invalid_nodes_collection",
            "message": "nodes must be an array of node metric records.",
        })

    seen_ids: set[str] = set()
    normalized_count = 0
    for index, row in enumerate(rows, start=1):
        if not isinstance(row, dict):
            errors.append({
                "code": "invalid_node_record",
                "row": index,
                "message": "Each node record must be an object.",
            })
            continue
        missing = [field for field in REQUIRED_FIELDS if field not in row]
        if missing:
            errors.append({
                "code": "missing_node_fields",
                "row": index,
                "fields": missing,
                "message": "Node record is missing required fields.",
            })
            continue

        region_id = str(row.get("region_id", "")).strip()
        label = str(row.get("label", "")).strip()
        lobar = str(row.get("lobar_parcellation", "")).strip()
        if not region_id:
            errors.append({"code": "missing_region_id", "row": index, "message": "region_id is required."})
        elif region_id in seen_ids:
            errors.append({"code": "duplicate_region_id", "row": index, "message": "region_id values must be unique."})
        else:
            seen_ids.add(region_id)
        if not label:
            errors.append({"code": "missing_region_label", "row": index, "message": "label is required."})
        if not lobar:
            errors.append({"code": "missing_lobar_parcellation", "row": index, "message": "lobar_parcellation is required."})

        values: dict[str, float | None] = {}
        for field in NUMERIC_FIELDS:
            values[field] = _number(row.get(field), field, index, errors)
        for field in ("betweenness_centrality", "degree", "strength"):
            value = values[field]
            if value is not None and value < 0:
                errors.append({
                    "code": "negative_metric",
                    "row": index,
                    "field": field,
                    "message": f"{field} cannot be negative.",
                })
        degree = values["degree"]
        if degree is not None and not degree.is_integer():
            errors.append({
                "code": "non_integer_degree",
                "row": index,
                "message": "degree must be a whole number of connected nodes.",
            })
        clustering = values["clustering_coefficient"]
        if clustering is not None and not 0 <= clustering <= 1:
            errors.append({
                "code": "clustering_out_of_range",
                "row": index,
                "message": "clustering_coefficient must be between 0 and 1.",
            })
        normalized_count += 1

    if expected_rows is not None and len(rows) != expected_rows:
        errors.append({
            "code": "row_count_mismatch",
            "expected": expected_rows,
            "actual": len(rows),
            "message": "Node metric row count does not match the requested expectation.",
        })
    if not rows:
        warnings.append({
            "code": "empty_node_metrics",
            "message": "No node metrics were supplied; no source data has been imported.",
        })

    return {
        "schema": REPORT_SCHEMA,
        "valid": not errors,
        "errors": errors,
        "warnings": warnings,
        "summary": {
            "rowCount": len(rows),
            "recordsWithRequiredFields": normalized_count,
            "uniqueRegionIds": len(seen_ids),
            "expectedRows": expected_rows,
            "sourceId": source_id if isinstance(source_id, str) else None,
            "representsPairwiseAdjacencyMatrix": False,
        },
        "biologicalValidation": "not_performed",
        "interpretation": (
            "This audit checks node-level summary metrics only. It does not "
            "reconstruct pairwise edge weights or validate feline biology."
        ),
    }


def load_input(path: str | Path) -> tuple[list[dict[str, Any]], str]:
    source_path = Path(path)
    if source_path.suffix.lower() == ".json":
        payload = json.loads(source_path.read_text(encoding="utf-8"))
        if not isinstance(payload, dict) or payload.get("schema") != SCHEMA:
            raise ValueError(f"JSON input must use schema {SCHEMA}.")
        return payload.get("nodes"), payload.get("source_id")

    if source_path.suffix.lower() == ".csv":
        with source_path.open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            if reader.fieldnames is None or any(field not in reader.fieldnames for field in REQUIRED_FIELDS):
                raise ValueError("CSV is missing one or more required node-metric columns.")
            return list(reader), SOURCE_ID

    raise ValueError("Input must be a .json or .csv file.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", help="Node-metrics JSON or CSV file")
    parser.add_argument("--expected-rows", type=int, default=None,
                        help="Optional expected number of rows; do not assume 151 unless verified for the supplied table")
    parser.add_argument("--output", help="Optional JSON report path")
    args = parser.parse_args()

    if args.expected_rows is not None and args.expected_rows < 1:
        parser.error("--expected-rows must be a positive integer")

    try:
        rows, source_id = load_input(args.input)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        parser.error(str(exc))

    report = _validate_rows(rows, source_id, args.expected_rows)
    rendered = json.dumps(report, indent=2, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(rendered + "\n", encoding="utf-8")
    print(rendered)
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
