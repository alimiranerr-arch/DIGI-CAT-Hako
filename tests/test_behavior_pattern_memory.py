import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "learn_behavior_patterns.py"
spec = importlib.util.spec_from_file_location("behavior_memory", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def event(t, name):
    return {"timestamp_seconds": t, "event_candidate": name}


class BehaviorPatternMemoryTests(unittest.TestCase):
    def test_repeated_transition_is_stored(self):
        payload = {"sequences": [{"subject_id": "cat-a", "events": [
            event(0, "approach_candidate"), event(1, "paw_reach_candidate"),
            event(2, "approach_candidate"), event(3, "paw_reach_candidate")
        ]}]}
        result = module.learn_behavior_patterns(payload, min_support=2)
        memory = result["memories"][0]
        self.assertIn({
            "from_event": "approach_candidate",
            "to_event": "paw_reach_candidate",
            "observed_count": 2,
            "first_observed_at": 1.0,
            "last_observed_at": 3.0,
            "support_threshold": 2,
            "status": "repeated_observation"
        }, memory["repeated_transitions"])

    def test_single_transition_is_not_promoted(self):
        payload = {"sequences": [{"subject_id": "cat-a", "events": [
            event(0, "approach_candidate"), event(1, "contact_observed")
        ]}]}
        result = module.learn_behavior_patterns(payload)
        self.assertEqual(result["memories"][0]["repeated_transitions"], [])

    def test_subject_memories_are_separate(self):
        payload = {"sequences": [
            {"subject_id": "a", "events": [event(0, "x"), event(1, "y"), event(2, "x"), event(3, "y")]},
            {"subject_id": "b", "events": [event(0, "x"), event(1, "z")]}
        ]}
        result = module.learn_behavior_patterns(payload)
        self.assertEqual(result["memories"][0]["subject_id"], "a")
        self.assertEqual(len(result["memories"][0]["repeated_transitions"]), 1)
        self.assertEqual(result["memories"][1]["repeated_transitions"], [])

    def test_next_candidate_requires_repeated_history(self):
        payload = {"sequences": [{"subject_id": "a", "events": [
            event(0, "approach"), event(1, "reach"),
            event(2, "approach"), event(3, "reach")
        ]}]}
        memory = module.learn_behavior_patterns(payload)["memories"][0]
        self.assertEqual(memory["last_observed_event"], "reach")
        self.assertEqual(memory["next_event_candidates"], [])

    def test_unsorted_events_are_sorted_by_timestamp(self):
        payload = {"sequences": [{"subject_id": "a", "events": [
            event(2, "b"), event(0, "a"), event(3, "c"), event(1, "b")
        ]}]}
        memory = module.learn_behavior_patterns(payload)["memories"][0]
        self.assertEqual(memory["event_counts"], {"a": 1, "b": 2, "c": 1})
        self.assertEqual(memory["last_observed_event"], "c")

    def test_source_frame_keys_are_preserved(self):
        payload = {"sequences": [{"subject_id": "cat-a", "events": [
            {**event(1, "approach_candidate"), "source_provenance": {
                "status": "linked", "source_frames": [
                    {"dataset_id": "D", "source_record_id": "r-1"},
                    {"dataset_id": "D", "video_id": "v1", "frame_index": 12}
                ]}}
        ]}]}
        result = module.learn_behavior_patterns(payload)
        memory = result["memories"][0]
        self.assertEqual(len(memory["source_record_keys"]), 2)
        self.assertEqual(result["source_record_keys"], memory["source_record_keys"])

    def test_missing_source_ids_are_not_fabricated(self):
        payload = {"sequences": [{"subject_id": "cat-a", "events": [
            {**event(1, "approach_candidate"), "source_provenance": {
                "status": "missing", "source_frames": []}}
        ]}]}
        result = module.learn_behavior_patterns(payload)
        self.assertEqual(result["source_record_keys"], [])

    def test_invalid_input_and_threshold_rejected(self):
        with self.assertRaises(ValueError):
            module.learn_behavior_patterns({"records": []})
        with self.assertRaises(ValueError):
            module.learn_behavior_patterns({"sequences": []}, min_support=0)


if __name__ == "__main__":
    unittest.main()
