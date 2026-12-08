import csv
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "datasets" / "johnson-2020-supplementary-table-s1.csv"
META_PATH = ROOT / "datasets" / "johnson-2020-supplementary-table-s1.metadata.json"


class JohnsonSupplementaryTableTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with CSV_PATH.open(newline="", encoding="utf-8") as handle:
            cls.rows = list(csv.DictReader(handle))
        cls.metadata = json.loads(META_PATH.read_text(encoding="utf-8"))

    def test_exactly_151_sequential_unique_regions(self):
        self.assertEqual(len(self.rows), 151)
        numbers = [int(row["region_number"]) for row in self.rows]
        self.assertEqual(numbers, list(range(1, 152)))
        labels = [row["label"] for row in self.rows]
        self.assertEqual(len(labels), len(set(labels)))

    def test_columns_match_the_visible_pdf_headers(self):
        self.assertEqual(
            list(self.rows[0]),
            [
                "region_number", "label", "lobe_parcellation",
                "betweenness_centrality", "degree",
                "participation_coefficient", "clustering_coefficient",
            ],
        )
        self.assertEqual(self.metadata["recordCount"], 151)
        self.assertFalse(self.metadata["interpretationLimits"][0] == "")

    def test_numeric_values_are_finite_and_raw_anomalies_are_preserved(self):
        for row in self.rows:
            self.assertGreaterEqual(int(row["betweenness_centrality"]), 0)
            self.assertGreaterEqual(int(row["degree"]), 0)
            self.assertGreaterEqual(float(row["participation_coefficient"]), 0)
            self.assertLessEqual(float(row["participation_coefficient"]), 1)
            self.assertGreaterEqual(float(row["clustering_coefficient"]), 0)
        anomalies = {
            row["label"]: float(row["clustering_coefficient"])
            for row in self.rows
            if float(row["clustering_coefficient"]) > 1
        }
        self.assertEqual(anomalies, {"CNB": 1.14, "PFdlR": 1.14})

    def test_caption_header_mismatch_is_explicitly_documented(self):
        mismatch = " ".join(self.metadata["sourceDiscrepancies"])
        self.assertIn("strength", mismatch.lower())
        self.assertIn("participation coefficient", mismatch.lower())
        self.assertIn("151-by-151", " ".join(self.metadata["interpretationLimits"]))

    def test_source_hashes_and_retrieval_status_are_recorded(self):
        self.assertEqual(self.metadata["retrievalHttpStatus"], 200)
        self.assertEqual(len(self.metadata["archiveSha256"]), 64)
        self.assertEqual(len(self.metadata["pdfSha256"]), 64)
        self.assertEqual(self.metadata["pdfPages"], 6)


if __name__ == "__main__":
    unittest.main()
