import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "reinforce_behavior_memory.py"
spec = importlib.util.spec_from_file_location("reinforce_memory", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def batch(count, first, last, last_subject=10, subject="cat-a"):
    return {"schema": "digicat-observed-pattern-memory-1.0", "minimum_repetitions": 2,
        "memories": [{"subject_id": subject, "observation_count": count + 1,
            "last_observation_at": last_subject, "event_counts": {"approach": count, "reach": count},
            "last_observed_event": "approach", "repeated_transitions": [{
                "from_event": "approach", "to_event": "reach", "observed_count": count,
                "first_observed_at": first, "last_observed_at": last,
                "support_threshold": 2, "status": "repeated_observation"}]}]}


class ReinforceBehaviorMemoryTests(unittest.TestCase):
    def test_new_evidence_increases_count_and_updates_times(self):
        memory = module.reinforce_behavior_memory(batch(2, 1, 3), batch(3, 5, 8, 12))["memories"][0]
        transition = memory["repeated_transitions"][0]
        self.assertEqual(transition["observed_count"], 5)
        self.assertEqual(transition["first_observed_at"], 1)
        self.assertEqual(transition["last_observed_at"], 8)
        self.assertEqual(memory["last_observation_at"], 12)

    def test_exact_same_batch_is_rejected(self):
        old = batch(2, 1, 3)
        incoming = batch(2, 1, 3)
        with self.assertRaisesRegex(ValueError, "already been applied"):
            module.reinforce_behavior_memory(old, incoming)

    def test_source_fingerprints_are_preserved_and_combined(self):
        old = batch(2, 1, 3)
        incoming = batch(3, 5, 8)
        old["source_batch_fingerprints"] = ["a" * 64]
        incoming["source_batch_fingerprints"] = ["b" * 64]
        result = module.reinforce_behavior_memory(old, incoming)
        self.assertEqual(result["source_batch_fingerprints"], ["a" * 64, "b" * 64])

    def test_partial_source_overlap_is_rejected(self):
        old = batch(2, 1, 3)
        incoming = batch(3, 5, 8)
        old["source_record_keys"] = ['{"subject_id":"cat-a","dataset_id":"D","source_record_id":"r1"}']
        incoming["source_record_keys"] = [
            '{"subject_id":"cat-a","dataset_id":"D","source_record_id":"r1"}',
            '{"subject_id":"cat-a","dataset_id":"D","source_record_id":"r2"}'
        ]
        with self.assertRaisesRegex(ValueError, "partial duplicate evidence"):
            module.reinforce_behavior_memory(old, incoming)

    def test_disjoint_source_keys_are_combined(self):
        old = batch(2, 1, 3)
        incoming = batch(3, 5, 8)
        old["source_record_keys"] = ["frame-a"]
        incoming["source_record_keys"] = ["frame-b"]
        result = module.reinforce_behavior_memory(old, incoming)
        self.assertEqual(result["source_record_keys"], ["frame-a", "frame-b"])

    def test_subjects_are_kept_separate(self):
        result = module.reinforce_behavior_memory(batch(2, 1, 3), batch(2, 1, 3, subject="cat-b"))
        self.assertEqual({m["subject_id"] for m in result["memories"]}, {"cat-a", "cat-b"})

    def test_event_counts_are_combined(self):
        result = module.reinforce_behavior_memory(batch(2, 1, 3), batch(3, 5, 8))
        self.assertEqual(result["memories"][0]["event_counts"], {"approach": 5, "reach": 5})

    def test_invalid_fingerprint_rejected(self):
        invalid = batch(3, 5, 8)
        invalid["source_batch_fingerprints"] = ["not-a-sha"]
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            module.reinforce_behavior_memory(batch(2, 1, 3), invalid)

    def test_invalid_schema_rejected(self):
        with self.assertRaises(ValueError):
            module.reinforce_behavior_memory({}, batch(2, 1, 3))

    def test_invalid_count_rejected(self):
        invalid = batch(2, 1, 3)
        invalid["memories"][0]["repeated_transitions"][0]["observed_count"] = -1
        with self.assertRaises(ValueError):
            module.reinforce_behavior_memory(batch(2, 1, 3), invalid)

    def test_invalid_timestamp_order_rejected(self):
        invalid = batch(2, 1, 3)
        invalid["memories"][0]["repeated_transitions"][0]["first_observed_at"] = 9
        with self.assertRaises(ValueError):
            module.reinforce_behavior_memory(batch(2, 1, 3), invalid)


if __name__ == "__main__":
    unittest.main()
