import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "audit_annotation_agreement.py"
spec = importlib.util.spec_from_file_location("annotation_agreement", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def record(annotator, label, **extra):
    return {
        "subject_id": "cat-a", "dataset_id": "D", "source_record_id": "r-1",
        "event_scope": "paw_reach", "annotator_id": annotator,
        "behavior_label": label, **extra
    }


def payload(records):
    return {"schema": "digicat-annotation-records-1.0", "records": records}


class AnnotationAgreementTests(unittest.TestCase):
    def test_matching_labels_are_agreement(self):
        report = module.audit_annotation_agreement(payload([
            record("person-1", "approach"), record("person-2", "approach")
        ]))
        self.assertEqual(report["summary"]["agreement_group_count"], 1)
        self.assertEqual(report["comparisons"][0]["status"], "agreement")

    def test_different_labels_are_sent_for_human_review(self):
        report = module.audit_annotation_agreement(payload([
            record("person-1", "approach"), record("person-2", "withdrawal")
        ]))
        self.assertEqual(report["summary"]["disagreement_group_count"], 1)
        self.assertEqual(report["comparisons"][0]["status"], "disagreement_requires_human_review")
        self.assertEqual(len(report["comparisons"][0]["labels"]), 2)

    def test_video_frame_identity_is_supported(self):
        a = {"subject_id": "cat-a", "dataset_id": "D", "video_id": "v1",
             "frame_index": 12, "annotator_id": "a", "behavior_label": "play"}
        b = {**a, "annotator_id": "b"}
        report = module.audit_annotation_agreement(payload([a, b]))
        self.assertEqual(report["summary"]["agreement_group_count"], 1)

    def test_different_subjects_are_not_compared(self):
        a = record("a", "approach")
        b = {**record("b", "withdrawal"), "subject_id": "cat-b"}
        report = module.audit_annotation_agreement(payload([a, b]))
        self.assertEqual(report["summary"]["comparable_group_count"], 0)
        self.assertEqual(report["summary"]["source_group_count"], 2)

    def test_different_event_scopes_are_not_compared(self):
        a = record("a", "approach")
        b = {**record("b", "withdrawal"), "event_scope": "tail_motion"}
        report = module.audit_annotation_agreement(payload([a, b]))
        self.assertEqual(report["summary"]["comparable_group_count"], 0)

    def test_same_annotator_duplicate_is_flagged(self):
        report = module.audit_annotation_agreement(payload([
            record("a", "approach"), record("a", "withdrawal")
        ]))
        self.assertEqual(report["comparisons"][0]["status"], "duplicate_annotation_by_same_annotator")
        self.assertEqual(report["summary"]["duplicate_annotator_group_count"], 1)

    def test_single_annotator_is_not_called_agreement(self):
        report = module.audit_annotation_agreement(payload([record("a", "approach")]))
        self.assertEqual(report["comparisons"][0]["status"], "single_annotator_only")
        self.assertIsNone(report["summary"]["agreement_ratio"])

    def test_confidence_range_is_checked(self):
        report = module.audit_annotation_agreement(payload([
            record("a", "approach", annotation_confidence=1.4),
            record("b", "approach", annotation_confidence=0.9)
        ]))
        self.assertIn("invalid_annotation_confidence", {i["code"] for i in report["issues"]})
        self.assertIsNone(report["comparisons"][0]["annotations"][0]["annotation_confidence"])

    def test_missing_source_identity_is_reported(self):
        item = {"subject_id": "cat-a", "annotator_id": "a", "behavior_label": "approach"}
        report = module.audit_annotation_agreement(payload([item]))
        self.assertEqual(report["summary"]["unmatchable_record_count"], 1)
        self.assertIn("missing_source_identity", {i["code"] for i in report["issues"]})

    def test_schema_validation(self):
        with self.assertRaises(ValueError):
            module.audit_annotation_agreement({"schema": "wrong", "records": []})


if __name__ == "__main__":
    unittest.main()
