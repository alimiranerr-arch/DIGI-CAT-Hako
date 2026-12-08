#!/usr/bin/env python3
"""Validate imported feline structural-connectome matrices without inventing data.

Accepted formats:
  JSON: {schema: "digicat-connectome-matrix-1.0", source_id, node_labels, matrix}
  CSV: first row = blank corner + column labels; first column = row labels.

This is a structural data-integrity check, not biological validation.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
from pathlib import Path
from typing import Any


SCHEMA = "digicat-connectome-matrix-1.0"
REPORT_SCHEMA = "digicat-connectome-matrix-audit-1.0"


def _validate(labels: Any, matrix: Any, source_id: Any, expected_nodes: int,
              symmetry_tolerance: float) -> dict[str, Any]:
    errors: list[str] = []
    warnings: list[str] = []
    if not isinstance(labels, list) or not labels or any(
        not isinstance(label, str) or not label.strip() for label in labels
    ):
        return {
            "schema": REPORT_SCHEMA, "valid": False,
            "errors": ["node_labels must be a non-empty list of non-empty strings"],
            "warnings": [], "nodeCount": 0, "matrixShape": None,
            "biologicalValidation": "not_performed",
        }
    n = len(labels)
    if len(set(labels)) != n:
        errors.append("node_labels contains duplicates")
    if expected_nodes is not None and n != expected_nodes:
        errors.append(f"expected {expected_nodes} nodes, received {n}")
    if not isinstance(source_id, str) or not source_id.strip():
        errors.append("source_id is required for provenance")
    if not isinstance(matrix, list) or len(matrix) != n:
        errors.append(f"matrix must contain exactly {n} rows")
        rows: list[Any] = []
    else:
        rows = matrix
    finite_values: list[float] = []
    for i, row in enumerate(rows):
        if not isinstance(row, list) or len(row) != n:
            errors.append(f"matrix row {i} must contain exactly {n} values")
            continue
        for j, value in enumerate(row):
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                errors.append(f"matrix[{i}][{j}] must be numeric")
                continue
            if not math.isfinite(value):
                errors.append(f"matrix[{i}][{j}] must be finite")
                continue
            if value < 0:
                errors.append(f"matrix[{i}][{j}] must not be negative")
            finite_values.append(float(value))
    if len(rows) == n and all(isinstance(row, list) and len(row) == n for row in rows):
        for i in range(n):
            for j in range(i + 1, n):
                a, b = rows[i][j], rows[j][i]
                if (isinstance(a, (int, float)) and not isinstance(a, bool)
                    and isinstance(b, (int, float)) and not isinstance(b, bool)
                    and math.isfinite(a) and math.isfinite(b)
                    and abs(a - b) > symmetry_tolerance):
                    errors.append(f"matrix is not symmetric at ({i},{j})")
                    break
            if errors and errors[-1].startswith("matrix is not symmetric"):
                break
        diagonal_nonzero = sum(
            1 for i in range(n)
            if isinstance(rows[i][i], (int, float)) and not isinstance(rows[i][i], bool)
            and math.isfinite(rows[i][i]) and rows[i][i] != 0
        )
        if diagonal_nonzero:
            warnings.append(f"{diagonal_nonzero} diagonal entries are non-zero; verify the source's self-connectivity convention")
    if not finite_values:
        warnings.append("No finite numeric matrix values were available for summary statistics")
    return {
        "schema": REPORT_SCHEMA,
        "valid": not errors,
        "errors": errors,
        "warnings": warnings,
        "sourceId": source_id if isinstance(source_id, str) else None,
        "nodeCount": n,
        "matrixShape": [len(rows), len(rows[0]) if rows and isinstance(rows[0], list) else 0],
        "expectedNodeCount": expected_nodes,
        "finiteValueCount": len(finite_values),
        "nonZeroValueCount": sum(value != 0 for value in finite_values),
        "minimum": min(finite_values) if finite_values else None,
        "maximum": max(finite_values) if finite_values else None,
        "symmetryTolerance": symmetry_tolerance,
        "biologicalValidation": "not_performed",
        "note": "A passing report checks matrix structure and numeric consistency only. It does not establish biological validity, directionality, synapses, or equivalence to the published 151-region matrix.",
    }


def audit_connectome_payload(payload: Any, expected_nodes: int = 151,
                             symmetry_tolerance: float = 1e-8) -> dict[str, Any]:
    if not isinstance(payload, dict) or payload.get("schema") != SCHEMA:
        return {
            "schema": REPORT_SCHEMA, "valid": False,
            "errors": [f"JSON payload schema must be {SCHEMA}"],
            "warnings": [], "nodeCount": 0, "matrixShape": None,
            "biologicalValidation": "not_performed",
        }
    return _validate(payload.get("node_labels"), payload.get("matrix"),
                     payload.get("source_id"), expected_nodes, symmetry_tolerance)


def load_connectome_file(path: str | Path) -> dict[str, Any]:
    path = Path(path)
    if path.suffix.lower() == ".json":
        return json.loads(path.read_text(encoding="utf-8"))
    if path.suffix.lower() == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.reader(handle))
        if not rows or len(rows[0]) < 2:
            raise ValueError("CSV must have a header row with node labels")
        labels = [value.strip() for value in rows[0][1:]]
        row_labels = [row[0].strip() if row else "" for row in rows[1:]]
        if row_labels != labels:
            raise ValueError("CSV row labels must match column labels in the same order")
        matrix = []
        for row in rows[1:]:
            if len(row) != len(labels) + 1:
                raise ValueError("CSV rows must have one row label plus one value per node")
            matrix.append([float(value) for value in row[1:]])
        return {"schema": SCHEMA, "source_id": "user_supplied_csv",
                "node_labels": labels, "matrix": matrix}
    raise ValueError("Only .json and .csv input files are supported")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", help="JSON or labelled CSV matrix")
    parser.add_argument("--expected-nodes", type=int, default=151)
    parser.add_argument("--symmetry-tolerance", type=float, default=1e-8)
    parser.add_argument("--output", help="Optional report JSON path")
    args = parser.parse_args()
    payload = load_connectome_file(args.input)
    report = audit_connectome_payload(payload, args.expected_nodes, args.symmetry_tolerance)
    rendered = json.dumps(report, indent=2, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(rendered + "\\n", encoding="utf-8")
    print(rendered)
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
