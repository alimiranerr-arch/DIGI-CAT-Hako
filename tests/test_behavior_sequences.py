import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "extract_behavior_sequences.py"
spec = importlib.util.spec_from_file_location("behavior_sequences", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def rec(subject, t, center_x, paw_x=.5, target_x=.8, contact=False):
    return {
        "subject_id": subject,
        "timestamp_seconds": t,
        "interaction_target": {"x": target_x, "y": .5},
        "contact_observed": contact,
        "keypoints": {
            "neck": {"x": center_x, "y": .5},
            "left_shoulder": {"x": center_x, "y": .45},
            "right_shoulder": {"x": center_x, "y": .55},
            "left_hip": {"x": center_x - .05, "y": .5},
            "right_hip": {"x": center_x - .05, "y": .55},
            "left_front_paw": {"x": paw_x, "y": .5},
        }
    }


class BehaviorSequenceTests(unittest.TestCase):
    def test_approach_requires_annotated_target(self):
        rows = [rec("A", 0, .2), rec("A", .1, .24), rec("A", .2, .29)]
        result = module.extract_behavior_sequences({"records": rows})
        names = result["sequences"][0]["ordered_event_names"]
        self.assertIn("approach_candidate", names)

    def test_no_target_means_no_approach_or_reach(self):
        rows = [rec("A", 0, .2), rec("A", .1, .24)]
        for row in rows:
            row.pop("interaction_target")
        result = module.extract_behavior_sequences({"records": rows})
        self.assertEqual(result["sequences"][0]["event_count"], 0)


    def test_paw_reach_requires_targetward_motion_and_extension(self):
        first = rec("A", 0, .2, paw_x=.3, target_x=.8)
        second = rec("A", .1, .2, paw_x=.5, target_x=.8)
        result = module.extract_behavior_sequences({"records": [first, second]})
        self.assertIn("paw_reach_candidate", result["sequences"][0]["ordered_event_names"])

    def test_contact_only_from_explicit_annotation(self):
        rows = [rec("A", 0, .2, contact=False), rec("A", .1, .2, contact=True)]
        result = module.extract_behavior_sequences({"records": rows})
        self.assertEqual(result["sequences"][0]["ordered_event_names"], ["contact_observed"])

    def test_subjects_are_kept_separate(self):
        rows = [rec("A", 0, .2), rec("A", .1, .25), rec("B", 0, .7), rec("B", .1, .65)]
        result = module.extract_behavior_sequences({"records": rows})
        self.assertEqual({s["subject_id"] for s in result["sequences"]}, {"A", "B"})

    def test_large_gaps_are_not_bridged(self):
        rows = [rec("A", 0, .2), rec("A", 2, .4)]
        result = module.extract_behavior_sequences({"records": rows}, max_gap=.5)
        self.assertEqual(result["sequences"][0]["event_count"], 0)

    def test_frame_index_uses_fps(self):
        rows = [rec("A", 0, .2), rec("A", .1, .25)]
        for i, row in enumerate(rows):
            row.pop("timestamp_seconds")
            row["frame_index"] = i * 3
        result = module.extract_behavior_sequences({"records": rows}, fps=30)
        self.assertIn("approach_candidate", result["sequences"][0]["ordered_event_names"])

    def test_invalid_parameters_rejected(self):
        with self.assertRaises(ValueError):
            module.extract_behavior_sequences({"records": []}, fps=0)
        with self.assertRaises(ValueError):
            module.extract_behavior_sequences({"records": []}, max_gap=0)


if __name__ == "__main__":
    unittest.main()
