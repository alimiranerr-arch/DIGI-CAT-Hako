import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "manage_annotation_review.py"
spec = importlib.util.spec_from_file_location("annotation_review", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def comparison(status, source_id, labels):
    return {
        "status": status,
        "source_identity": {"subject_id": "cat-a", "dataset_id": "D",
                            "event_scope": "motion", "source_identity_type": "record",
                            "source_identity_value": source_id},
        "labels": labels,
        "annotations": [{"annotator_id": "a", "behavior_label": labels[0]}],
        "duplicate_annotator_ids": []
    }


def audit(items):
    return {"schema": "digicat-annotation-agreement-audit-1.0", "comparisons": items}


class AnnotationReviewTests(unittest.TestCase):
    def test_disagreements_are_high_priority_and_first(self):
        queue = module.build_review_queue(audit([
            comparison("single_annotator_only", "r2", ["walk"]),
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        self.assertEqual(queue["items"][0]["priority"], "high")
        self.assertEqual(queue["summary"]["pending_count"], 2)

    def test_agreement_is_not_queued(self):
        queue = module.build_review_queue(audit([comparison("agreement", "r1", ["walk"])]))
        self.assertEqual(queue["items"], [])

    def test_decision_appends_without_mutating_original(self):
        queue = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        item_id = queue["items"][0]["item_id"]
        updated = module.append_review_decision(
            queue, item_id, "needs_more_evidence", "reviewer-1",
            "Frame is occluded.", "2026-12-07T12:00:00Z"
        )
        self.assertEqual(len(queue["items"][0]["decision_history"]), 0)
        self.assertEqual(len(updated["items"][0]["decision_history"]), 1)
        self.assertEqual(updated["items"][0]["review_status"], "decision_recorded")
        self.assertEqual(updated["summary"]["pending_count"], 0)

    def test_decisions_can_be_appended_as_history(self):
        queue = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        item_id = queue["items"][0]["item_id"]
        first = module.append_review_decision(queue, item_id, "unresolved", "r1", reviewed_at="t1")
        second = module.append_review_decision(first, item_id, "accepted_label", "r2", "Rechecked", "t2", "walk")
        self.assertEqual([x["decision_number"] for x in second["items"][0]["decision_history"]], [1, 2])

    def test_prior_decisions_are_reconnected_by_stable_item_id(self):
        initial = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        item_id = initial["items"][0]["item_id"]
        decision = {"item_id": item_id, "decision": "unresolved", "reviewer_id": "r1"}
        rebuilt = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]), [decision])
        self.assertEqual(rebuilt["items"][0]["review_status"], "decision_recorded")
        self.assertEqual(len(rebuilt["items"][0]["decision_history"]), 1)


    def test_accepted_label_requires_and_records_explicit_choice(self):
        queue = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        item_id = queue["items"][0]["item_id"]
        with self.assertRaises(ValueError):
            module.append_review_decision(queue, item_id, "accepted_label", "reviewer")
        updated = module.append_review_decision(
            queue, item_id, "accepted_label", "reviewer",
            reviewed_at="t1", selected_label="walk"
        )
        self.assertEqual(updated["items"][0]["decision_history"][0]["selected_label"], "walk")

    def test_prior_queue_can_be_reused_directly(self):
        old = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        item_id = old["items"][0]["item_id"]
        old = module.append_review_decision(old, item_id, "unresolved", "reviewer", reviewed_at="t1")
        rebuilt = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]), old)
        self.assertEqual(rebuilt["items"][0]["review_status"], "decision_recorded")
        self.assertEqual(len(rebuilt["items"][0]["decision_history"]), 1)

    def test_invalid_decision_rejected(self):
        queue = module.build_review_queue(audit([
            comparison("disagreement_requires_human_review", "r1", ["walk", "run"])
        ]))
        with self.assertRaises(ValueError):
            module.append_review_decision(queue, queue["items"][0]["item_id"], "guess", "reviewer")

    def test_unknown_item_rejected(self):
        queue = module.build_review_queue(audit([]))
        with self.assertRaises(ValueError):
            module.append_review_decision(queue, "missing", "unresolved", "reviewer")

    def test_invalid_schema_rejected(self):
        with self.assertRaises(ValueError):
            module.build_review_queue({"schema": "wrong", "comparisons": []})


if __name__ == "__main__":
    unittest.main()
