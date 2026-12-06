import importlib.util
import math
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "analyze_paw_coordination.py"
spec = importlib.util.spec_from_file_location("paw_coordination", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def record(subject, t, x):
    # Four paws receive related or independent trajectories at the same timestamps.
    return {"subject_id": subject, "timestamp_seconds": t, "keypoints": {
        "left_front_paw": {"x": x, "y": .2},
        "right_front_paw": {"x": x, "y": .3},
        "left_back_paw": {"x": .5 + .1 * math.sin(t * 3), "y": .7},
        "right_back_paw": {"x": .5 + .1 * math.cos(t * 2), "y": .8},
    }}


class PawCoordinationTests(unittest.TestCase):
    def test_correlated_paws_are_reported_as_candidate(self):
        rows = [record("cat-1", i * .1, .5 + .1 * math.sin(i * .4)) for i in range(30)]
        result = module.analyze_paw_coordination({"records": rows})
        pair = next(p for p in result["pairs"] if
                    p["paw_a"] == "left_front_paw" and p["paw_b"] == "right_front_paw")
        self.assertEqual(pair["coordination_candidate"], "positive_speed_coupling_candidate")
        self.assertGreater(pair["correlation"], .99)

    def test_tracks_from_different_subjects_are_not_mixed(self):
        rows = [record("A", i * .1, .5 + .1 * math.sin(i * .4)) for i in range(20)]
        rows += [record("B", i * .1, .5 + .1 * math.cos(i * .3)) for i in range(20)]
        result = module.analyze_paw_coordination({"records": rows})
        self.assertEqual({p["subject_id"] for p in result["pairs"]}, {"A", "B"})
        self.assertEqual(result["pair_count"], 12)

    def test_short_track_is_insufficient(self):
        rows = [record("A", i * .1, .5 + i * .01) for i in range(5)]
        result = module.analyze_paw_coordination({"records": rows})
        self.assertTrue(all(p["correlation"] is None for p in result["pairs"]))

    def test_large_gaps_are_not_bridged(self):
        rows = [record("A", t, .5 + i * .01) for i, t in enumerate([0, .1, .2, 2, 2.1, 2.2])]
        result = module.analyze_paw_coordination({"records": rows}, max_gap=.25)
        self.assertTrue(all(p["paired_sample_count"] < 8 for p in result["pairs"]))

    def test_frame_index_uses_fps(self):
        rows = [{"subject_id": "A", "frame_index": i, "keypoints": {
            paw: {"x": .5 + .1 * math.sin(i * .2), "y": .5}
            for paw in module.PAWS}} for i in range(20)]
        result = module.analyze_paw_coordination({"records": rows}, fps=30)
        self.assertTrue(all(p["paired_sample_count"] > 0 for p in result["pairs"]))

    def test_invalid_parameters_rejected(self):
        with self.assertRaises(ValueError):
            module.analyze_paw_coordination({"records": []}, fps=0)
        with self.assertRaises(ValueError):
            module.analyze_paw_coordination({"records": []}, min_samples=2)


if __name__ == "__main__":
    unittest.main()
