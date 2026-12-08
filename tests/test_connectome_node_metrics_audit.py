import csv
import json
import tempfile
import unittest
from pathlib import Path

from tools.audit_connectome_node_metrics import (
    SCHEMA,
    SOURCE_ID,
    _validate_rows,
    load_input,
)


def node(region_id="1", **overrides):
    record = {
        "region_id": region_id,
        "label": f"region-{region_id}",
        "lobar_parcellation": "frontal",
        "betweenness_centrality": 0.25,
        "degree": 4,
        "clustering_coefficient": 0.5,
        "strength": 120.0,
    }
    record.update(overrides)
    return record


class ConnectomeNodeMetricsAuditTests(unittest.TestCase):
    def test_valid_node_metrics_pass_without_claiming_edge_matrix(self):
        report = _validate_rows([node(), node("2")], SOURCE_ID, 2)
        self.assertTrue(report["valid"], report["errors"])
        self.assertEqual(report["summary"]["rowCount"], 2)
        self.assertFalse(report["summary"]["representsPairwiseAdjacencyMatrix"])
        self.assertEqual(report["biologicalValidation"], "not_performed")

    def test_duplicate_region_ids_are_rejected(self):
        report = _validate_rows([node("1"), node("1")], SOURCE_ID, None)
        self.assertIn("duplicate_region_id", [item["code"] for item in report["errors"]])

    def test_negative_and_non_finite_metrics_are_rejected(self):
        report = _validate_rows([
            node("1", strength=-1),
            node("2", betweenness_centrality="nan"),
        ], SOURCE_ID, None)
        codes = [item["code"] for item in report["errors"]]
        self.assertIn("negative_metric", codes)
        self.assertIn("non_finite_value", codes)

    def test_degree_must_be_integer_and_clustering_must_be_bounded(self):
        report = _validate_rows([
            node("1", degree=1.5),
            node("2", clustering_coefficient=1.2),
        ], SOURCE_ID, None)
        codes = [item["code"] for item in report["errors"]]
        self.assertIn("non_integer_degree", codes)
        self.assertIn("clustering_out_of_range", codes)

    def test_missing_labels_and_parcellation_are_rejected(self):
        report = _validate_rows([
            node("1", label=" ", lobar_parcellation=""),
        ], SOURCE_ID, None)
        codes = [item["code"] for item in report["errors"]]
        self.assertIn("missing_region_label", codes)
        self.assertIn("missing_lobar_parcellation", codes)

    def test_expected_row_count_is_optional_and_checked_when_supplied(self):
        report = _validate_rows([node()], SOURCE_ID, 151)
        self.assertIn("row_count_mismatch", [item["code"] for item in report["errors"]])
        self.assertTrue(_validate_rows([node()], SOURCE_ID, None)["valid"])

    def test_wrong_source_id_is_rejected(self):
        report = _validate_rows([node()], "unknown-source", None)
        self.assertIn("source_provenance_mismatch", [item["code"] for item in report["errors"]])

    def test_json_loader_checks_schema(self):
        payload = {"schema": SCHEMA, "source_id": SOURCE_ID, "nodes": [node()]}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "metrics.json"
            path.write_text(json.dumps(payload), encoding="utf-8")
            rows, source_id = load_input(path)
        self.assertEqual(rows[0]["region_id"], "1")
        self.assertEqual(source_id, SOURCE_ID)

    def test_csv_loader_reads_required_columns(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "metrics.csv"
            with path.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=list(node().keys()))
                writer.writeheader()
                writer.writerow(node())
            rows, source_id = load_input(path)
        self.assertEqual(len(rows), 1)
        self.assertEqual(source_id, SOURCE_ID)

    def test_non_object_rows_are_rejected(self):
        report = _validate_rows([None], SOURCE_ID, None)
        self.assertIn("invalid_node_record", [item["code"] for item in report["errors"]])


if __name__ == "__main__":
    unittest.main()
