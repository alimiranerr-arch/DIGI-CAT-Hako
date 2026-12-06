import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "classify_pose_motion.py"
spec = importlib.util.spec_from_file_location("pose_motion_classifier", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PoseMotionClassifierTests(unittest.TestCase):
    def test_stationary_like(self):
        result = module.classify_motion({"records": [{"record_id": "a", "motion": {
            "valid": True, "normalized_speed_per_second": .01}}]})
        self.assertEqual(result["records"][0]["motion_state_candidate"], "stationary_like")

    def test_locomotion_like(self):
        result = module.classify_motion({"records": [{"motion": {
            "valid": True, "normalized_speed_per_second": .08}}]})
        self.assertEqual(result["records"][0]["motion_state_candidate"], "locomotion_like")

    def test_rapid_image_motion(self):
        result = module.classify_motion({"records": [{"motion": {
            "valid": True, "normalized_speed_per_second": .2}}]})
        self.assertEqual(result["records"][0]["motion_state_candidate"], "rapid_image_motion")

    def test_invalid_measurement_is_insufficient(self):
        result = module.classify_motion({"records": [{"motion": {"valid": False}}]})
        self.assertEqual(result["records"][0]["motion_state_candidate"], "insufficient_data")

    def test_thresholds_must_be_ordered(self):
        with self.assertRaises(ValueError):
            module.classify_motion({"records": []}, .2, .1)


if __name__ == "__main__":
    unittest.main()
