import importlib.util
import math
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "analyze_paw_cycles.py"
spec = importlib.util.spec_from_file_location("paw_cycle_analyzer", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def pose_record(subject, t, x, y=.5, paw="left_front_paw"):
    return {"subject_id": subject, "timestamp_seconds": t,
            "keypoints": {paw: {"x": x, "y": y, "confidence": .99}}}


class PawCycleAnalyzerTests(unittest.TestCase):
    def test_repeating_motion_is_only_a_candidate(self):
        # Smooth repeated trajectory; speed peaks repeat at a stable interval.
        records = [pose_record("cat-A", i * .05, .5 + .12 * math.sin(2 * math.pi * i * .05))
                   for i in range(81)]
        result = module.analyze_paw_cycles({"records": records}, max_gap=.1, min_speed=.03)
        track = next(t for t in result["tracks"] if t["paw"] == "left_front_paw")
        self.assertEqual(track["motion_pattern_candidate"], "repetitive_paw_motion_candidate")
        self.assertFalse(track["is_trained_prediction"])
        self.assertGreaterEqual(track["speed_peak_count"], 3)

    def test_short_track_is_insufficient(self):
        records = [pose_record("cat-A", i * .1, .4 + i * .01) for i in range(4)]
        result = module.analyze_paw_cycles({"records": records})
        self.assertEqual(result["tracks"][0]["motion_pattern_candidate"], "insufficient_data")

    def test_subjects_are_never_joined(self):
        records = [pose_record("A", i * .1, .4 + i * .01) for i in range(5)]
        records += [pose_record("B", i * .1, .6 - i * .01) for i in range(5)]
        result = module.analyze_paw_cycles({"records": records})
        self.assertEqual({t["subject_id"] for t in result["tracks"]}, {"A", "B"})

    def test_large_time_gap_breaks_speed_intervals(self):
        records = [pose_record("A", t, .4 + i * .02) for i, t in enumerate([0, .1, .2, 2, 2.1, 2.2, 2.3])]
        result = module.analyze_paw_cycles({"records": records}, max_gap=.25)
        self.assertEqual(result["tracks"][0]["motion_pattern_candidate"], "insufficient_data")

    def test_frame_index_can_use_fps(self):
        records = [{"subject_id": "A", "frame_index": i,
                    "keypoints": {"right_back_paw": {"x": .5 + .1 * math.sin(i), "y": .5}}}
                   for i in range(20)]
        result = module.analyze_paw_cycles({"records": records}, fps=30)
        self.assertEqual(result["track_count"], 1)
        self.assertEqual(result["tracks"][0]["paw"], "right_back_paw")

    def test_invalid_fps_rejected(self):
        with self.assertRaises(ValueError):
            module.analyze_paw_cycles({"records": []}, fps=0)


if __name__ == "__main__":
    unittest.main()
