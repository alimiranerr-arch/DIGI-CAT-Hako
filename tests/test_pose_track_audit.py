import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "audit_pose_tracks.py"
spec = importlib.util.spec_from_file_location("pose_track_audit", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def record(record_id, subject, frame, x):
    points = {name: {"x": x, "y": 0.5, "confidence": 0.9}
              for name in ("neck", "left_shoulder", "right_shoulder", "left_hip", "right_hip")}
    return {"record_id": record_id, "subject_id": subject, "frame_index": frame, "keypoints": points}


class PoseTrackAuditTests(unittest.TestCase):
    def test_separate_subjects_are_audited_independently(self):
        result = module.audit_tracks({"records": [
            record("a1", "cat-a", 1, .1), record("b1", "cat-b", 1, .9),
            record("a2", "cat-a", 2, .11), record("b2", "cat-b", 2, .89)]})
        self.assertEqual(result["subject_count"], 2)
        self.assertEqual(result["issue_count"], 0)

    def test_large_displacement_is_flagged_not_repaired(self):
        result = module.audit_tracks({"records": [
            record("a1", "cat-a", 1, .1), record("a2", "cat-a", 2, .8)]})
        self.assertEqual(result["issues"][0]["type"], "possible_track_jump")
        self.assertEqual(result["issues"][0]["from_record_id"], "a1")

    def test_duplicate_subject_frame_is_flagged(self):
        result = module.audit_tracks({"records": [
            record("a1", "cat-a", 1, .1), record("a2", "cat-a", 1, .12)]})
        self.assertIn("duplicate_subject_frame", [issue["type"] for issue in result["issues"]])

    def test_missing_pose_points_do_not_create_jump(self):
        a = record("a1", "cat-a", 1, .1)
        b = record("a2", "cat-a", 2, .9)
        b["keypoints"] = {}
        result = module.audit_tracks({"records": [a, b]})
        self.assertEqual(result["issue_count"], 0)

    def test_invalid_threshold_rejected(self):
        with self.assertRaises(ValueError):
            module.audit_tracks({"records": []}, 0)


if __name__ == "__main__":
    unittest.main()
