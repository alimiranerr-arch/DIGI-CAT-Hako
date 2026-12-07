import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "measure_annotation_reliability.py"
spec = importlib.util.spec_from_file_location("annotation_reliability", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def rec(frame, annotator, label, subject="cat-a"):
    return {"subject_id": subject, "dataset_id": "D", "video_id": "v1",
            "frame_index": frame, "event_scope": "behavior",
            "annotator_id": annotator, "behavior_label": label}


def payload(records):
    return {"schema": "digicat-annotation-records-1.0", "records": records}


class AnnotationReliabilityTests(unittest.TestCase):
    def test_perfect_two_annotator_agreement_has_kappa_one(self):
        rows = [rec(1,"a","play"),rec(1,"b","play"),rec(2,"a","rest"),rec(2,"b","rest")]
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["pairwise_cohen_kappa"][0]["cohens_kappa"], 1.0)

    def test_systematic_disagreement_has_negative_kappa(self):
        rows = [rec(1,"a","play"),rec(1,"b","rest"),rec(2,"a","rest"),rec(2,"b","play")]
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["pairwise_cohen_kappa"][0]["cohens_kappa"], -1.0)

    def test_pairwise_uses_only_shared_items(self):
        rows = [rec(1,"a","play"),rec(1,"b","play"),rec(2,"a","rest"),rec(3,"b","rest")]
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["pairwise_cohen_kappa"][0]["item_count"], 1)

    def test_fleiss_kappa_for_balanced_three_raters(self):
        rows = []
        for frame, labels in [(1,["play","play","play"]),(2,["rest","rest","rest"]),(3,["play","play","rest"])]:
            rows.extend(rec(frame,name,label) for name,label in zip(["a","b","c"],labels))
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["fleiss_kappa"]["status"], "computed")
        self.assertAlmostEqual(result["fleiss_kappa"]["fleiss_kappa"], 0.55, places=6)

    def test_fleiss_skips_unbalanced_ratings(self):
        rows = [rec(1,"a","play"),rec(1,"b","play"),rec(2,"a","rest"),rec(2,"b","rest"),rec(2,"c","rest")]
        self.assertEqual(module.measure_annotation_reliability(payload(rows))["fleiss_kappa"]["status"], "not_computable")

    def test_duplicate_annotator_rating_is_reported_and_skipped(self):
        rows = [rec(1,"a","play"),rec(1,"a","rest"),rec(1,"b","play")]
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["summary"]["skipped_record_count"], 1)
        self.assertIn("duplicate_annotator_rating", {i["code"] for i in result["issues"]})

    def test_duplicate_group_is_excluded_from_reliability(self):
        rows = [rec(1,"a","play"),rec(1,"a","rest"),rec(1,"b","play"),
                rec(2,"a","rest"),rec(2,"b","rest")]
        result = module.measure_annotation_reliability(payload(rows))
        self.assertEqual(result["summary"]["multi_annotator_group_count"], 1)
        self.assertEqual(result["pairwise_cohen_kappa"][0]["item_count"], 1)

    def test_subjects_are_not_mixed(self):
        rows = [rec(1,"a","play","cat-a"),rec(1,"b","play","cat-b")]
        self.assertEqual(module.measure_annotation_reliability(payload(rows))["summary"]["multi_annotator_group_count"], 0)

    def test_kappa_undefined_when_expected_agreement_is_one(self):
        rows = [rec(1,"a","play"),rec(1,"b","play")]
        self.assertIsNone(module.measure_annotation_reliability(payload(rows))["pairwise_cohen_kappa"][0]["cohens_kappa"])

    def test_schema_is_required(self):
        with self.assertRaises(ValueError):
            module.measure_annotation_reliability({"schema":"wrong","records":[]})


if __name__ == "__main__":
    unittest.main()
