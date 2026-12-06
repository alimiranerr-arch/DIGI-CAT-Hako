import math
import unittest
from tools.analyze_cat_video import normalize_motion, frame_record

class CatVideoFeatureTests(unittest.TestCase):
    def test_motion_normalization_is_bounded(self):
        self.assertEqual(normalize_motion(0), 0)
        self.assertEqual(normalize_motion(48), 1)
        self.assertEqual(normalize_motion(200), 1)
        self.assertAlmostEqual(normalize_motion(24), .5)

    def test_non_finite_motion_is_rejected(self):
        with self.assertRaises(ValueError):
            normalize_motion(float("nan"))

    def test_frame_record_keeps_unmeasured_channels_unknown(self):
        row = frame_record(1.25, 24, 127.5)
        self.assertEqual(row["stimuli"]["visual"], .5)
        self.assertIsNone(row["stimuli"]["sound"])
        self.assertIsNone(row["stimuli"]["smell"])
        self.assertIn("not cat-specific", row["interpretation"])

if __name__ == "__main__":
    unittest.main()
