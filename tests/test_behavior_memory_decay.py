import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "decay_behavior_memory.py"
spec = importlib.util.spec_from_file_location("decay_memory", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def payload():
    return {
        "schema": "digicat-observed-pattern-memory-1.0",
        "memories": [{
            "subject_id": "cat-a",
            "observation_count": 5,
            "last_observation_at": 20.0,
            "repeated_transitions": [{
                "from_event": "approach",
                "to_event": "reach",
                "observed_count": 4,
                "first_observed_at": 2.0,
                "last_observed_at": 10.0,
                "support_threshold": 2,
                "status": "repeated_observation"
            }]
        }]
    }


class DecayBehaviorMemoryTests(unittest.TestCase):
    def test_half_life_halves_effective_support(self):
        result = module.decay_behavior_memory(payload(), half_life_seconds=10, as_of=20)
        item = result["memories"][0]["transitions"][0]
        self.assertEqual(item["age_seconds"], 10)
        self.assertEqual(item["effective_support"], 2.0)
        self.assertEqual(item["decay_status"], "active")

    def test_latest_observation_is_default_reference_time(self):
        result = module.decay_behavior_memory(payload(), half_life_seconds=10)
        item = result["memories"][0]["transitions"][0]
        self.assertEqual(item["age_seconds"], 10)

    def test_old_pattern_becomes_fading_then_forgotten_candidate(self):
        fading = module.decay_behavior_memory(payload(), half_life_seconds=10,
                                               minimum_effective_support=1, as_of=40)
        self.assertEqual(fading["memories"][0]["transitions"][0]["decay_status"], "fading")
        forgotten = module.decay_behavior_memory(payload(), half_life_seconds=10,
                                                  minimum_effective_support=1, as_of=60)
        self.assertEqual(forgotten["memories"][0]["transitions"][0]["decay_status"], "forgotten_candidate")

    def test_raw_evidence_is_preserved(self):
        result = module.decay_behavior_memory(payload(), half_life_seconds=10, as_of=50)
        item = result["memories"][0]["transitions"][0]
        self.assertEqual(item["observed_count"], 4)
        self.assertEqual(item["first_observed_at"], 2.0)
        self.assertEqual(item["last_observed_at"], 10.0)

    def test_subjects_use_separate_default_reference_times(self):
        data = payload()
        data["memories"].append({
            "subject_id": "cat-b", "observation_count": 1, "last_observation_at": 100.0,
            "repeated_transitions": [{
                "from_event": "x", "to_event": "y", "observed_count": 2,
                "first_observed_at": 90.0, "last_observed_at": 90.0
            }]
        })
        result = module.decay_behavior_memory(data, half_life_seconds=10)
        self.assertEqual(result["memories"][0]["transitions"][0]["age_seconds"], 10)
        self.assertEqual(result["memories"][1]["transitions"][0]["age_seconds"], 10)

    def test_invalid_parameters_rejected(self):
        with self.assertRaises(ValueError):
            module.decay_behavior_memory(payload(), half_life_seconds=0)
        with self.assertRaises(ValueError):
            module.decay_behavior_memory(payload(), minimum_effective_support=0)
        with self.assertRaises(ValueError):
            module.decay_behavior_memory(payload(), as_of=float("nan"))

    def test_wrong_schema_rejected(self):
        with self.assertRaises(ValueError):
            module.decay_behavior_memory({"schema": "wrong", "memories": []})


if __name__ == "__main__":
    unittest.main()
