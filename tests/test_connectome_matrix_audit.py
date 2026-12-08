import json
import tempfile
import unittest
from pathlib import Path

from tools.audit_connectome_matrix import (
    SCHEMA, audit_connectome_payload, load_connectome_file,
)


def payload(matrix=None, labels=None):
    labels = labels or ["A", "B", "C"]
    matrix = matrix if matrix is not None else [
        [0, 0.2, 0], [0.2, 0, 0.3], [0, 0.3, 0]
    ]
    return {"schema": SCHEMA, "source_id": "test-fixture",
            "node_labels": labels, "matrix": matrix}


class ConnectomeMatrixAuditTests(unittest.TestCase):
    def test_valid_symmetric_matrix(self):
        report = audit_connectome_payload(payload(), expected_nodes=3)
        self.assertTrue(report["valid"], report["errors"])
        self.assertEqual(report["nodeCount"], 3)
        self.assertEqual(report["nonZeroValueCount"], 4)

    def test_wrong_node_count_is_rejected(self):
        report = audit_connectome_payload(payload(), expected_nodes=151)
        self.assertFalse(report["valid"])
        self.assertTrue(any("expected 151" in error for error in report["errors"]))

    def test_asymmetric_matrix_is_rejected(self):
        report = audit_connectome_payload(payload([[0, 0.2], [0.1, 0]], ["A", "B"]),
                                          expected_nodes=2)
        self.assertFalse(report["valid"])
        self.assertTrue(any("not symmetric" in error for error in report["errors"]))

    def test_negative_and_nonfinite_values_are_rejected(self):
        report = audit_connectome_payload(
            payload([[0, -1], [-1, float("inf")]], ["A", "B"]),
            expected_nodes=2)
        self.assertFalse(report["valid"])
        self.assertTrue(any("negative" in error for error in report["errors"]))
        self.assertTrue(any("finite" in error for error in report["errors"]))

    def test_duplicate_labels_and_missing_source_are_rejected(self):
        data = payload([[0, 1], [1, 0]], ["A", "A"])
        data["source_id"] = ""
        report = audit_connectome_payload(data, expected_nodes=2)
        self.assertFalse(report["valid"])
        self.assertTrue(any("duplicates" in error for error in report["errors"]))
        self.assertTrue(any("source_id" in error for error in report["errors"]))

    def test_nonzero_diagonal_is_warning_not_silent_rewrite(self):
        report = audit_connectome_payload(payload([[1, 0], [0, 0]], ["A", "B"]),
                                          expected_nodes=2)
        self.assertTrue(report["valid"], report["errors"])
        self.assertTrue(any("diagonal" in warning for warning in report["warnings"]))

    def test_json_loader(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "matrix.json"
            path.write_text(json.dumps(payload()), encoding="utf-8")
            self.assertEqual(load_connectome_file(path)["source_id"], "test-fixture")

    def test_csv_loader_preserves_labels_and_values(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "matrix.csv"
            path.write_text(",A,B\nA,0,0.5\nB,0.5,0\n", encoding="utf-8")
            loaded = load_connectome_file(path)
            report = audit_connectome_payload(loaded, expected_nodes=2)
            self.assertTrue(report["valid"], report["errors"])
            self.assertEqual(loaded["node_labels"], ["A", "B"])

    def test_csv_label_order_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.csv"
            path.write_text(",A,B\nB,0,1\nA,1,0\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                load_connectome_file(path)


if __name__ == "__main__":
    unittest.main()
