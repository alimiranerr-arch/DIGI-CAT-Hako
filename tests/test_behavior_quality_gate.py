import importlib.util
import sys
import unittest
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))
MODULE_PATH = TOOLS / "gate_behavior_observations.py"
spec = importlib.util.spec_from_file_location("behavior_quality_gate", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def event(name="approach_candidate", timestamp=1.0, evidence=True):
    row = {"event_candidate": name, "timestamp_seconds": timestamp,
           "subject_id": "cat-a"}
    if evidence:
        row["evidence"] = "Visible target distance decreased."
    return row


def data(sequences):
    return {"schema": "digicat-behavior-sequences-1.0", "sequences": sequences}


def sequence(events, subject="cat-a"):
    return {"subject_id": subject, "event_count": len(events), "events": events,
            "ordered_event_names": [e["event_candidate"] for e in events]}


class BehaviorQualityGateTests(unittest.TestCase):
    def test_clean_sequence_accepted(self):
        report = module.gate_behavior_sequences(data([sequence([event()])]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 1)
        self.assertEqual(report["summary"]["quarantined_sequence_count"], 0)

    def test_warning_sequence_quarantined_by_default(self):
        report = module.gate_behavior_sequences(data([sequence([event(evidence=False)])]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)
        self.assertEqual(report["quarantined_records"][0]["issue_codes"], ["missing_evidence_note"])

    def test_error_sequence_never_accepted_even_with_zero_threshold(self):
        report = module.gate_behavior_sequences(data([sequence([event(timestamp=-1)])]), 0)
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)

    def test_mixed_sequences_are_separated(self):
        good = sequence([event()], "cat-a")
        bad = sequence([event(evidence=False)], "cat-b")
        report = module.gate_behavior_sequences(data([good, bad]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 1)
        self.assertEqual(report["summary"]["quarantined_sequence_count"], 1)
        self.assertEqual(report["accepted_for_descriptive_memory"]["sequences"], [good])

    def test_custom_threshold_can_allow_reviewed_warning(self):
        report = module.gate_behavior_sequences(
            data([sequence([event(evidence=False)])]), minimum_score=80)
        self.assertEqual(report["summary"]["accepted_sequence_count"], 1)

    def test_score_and_fingerprint_are_reported(self):
        report = module.gate_behavior_sequences(data([sequence([event()])]))
        item = report["accepted_records"][0]
        self.assertEqual(item["quality_score"], 100)
        self.assertEqual(len(item["sequence_fingerprint"]), 64)

    def test_empty_sequence_quarantined(self):
        empty = sequence([])
        report = module.gate_behavior_sequences(data([empty]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)
        self.assertIn("empty_event_sequence", report["quarantined_records"][0]["issue_codes"])

    def test_non_overlapping_segments_for_same_subject_are_accepted(self):
        first = sequence([event(timestamp=1), event(timestamp=2)], "cat-a")
        second = sequence([event(timestamp=3), event(timestamp=4)], "cat-a")
        report = module.gate_behavior_sequences(data([first, second]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 2)

    def test_overlapping_time_ranges_for_same_subject_are_quarantined(self):
        first = sequence([event(timestamp=1), event(timestamp=3)], "cat-a")
        second = sequence([event(timestamp=2), event(timestamp=4)], "cat-a")
        report = module.gate_behavior_sequences(data([first, second]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)
        for item in report["quarantined_records"]:
            self.assertIn("overlapping_subject_time_ranges", item["issue_codes"])

    def test_exact_duplicate_sequence_quarantined(self):
        repeated = sequence([event()])
        report = module.gate_behavior_sequences(data([repeated, repeated]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)
        for item in report["quarantined_records"]:
            self.assertIn("duplicate_sequence_in_batch", item["issue_codes"])

    def test_shared_source_record_quarantines_partial_overlap(self):
        first = sequence([event(timestamp=1)])
        second = sequence([event(timestamp=2)])
        first["events"][0]["source_provenance"] = {
            "status": "linked", "source_frames": [{"dataset_id": "D", "source_record_id": "rec-7"}]}
        second["events"][0]["source_provenance"] = {
            "status": "linked", "source_frames": [{"dataset_id": "D", "source_record_id": "rec-7"}]}
        report = module.gate_behavior_sequences(data([first, second]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 0)
        for item in report["quarantined_records"]:
            self.assertIn("overlapping_source_records", item["issue_codes"])

    def test_video_frame_identity_detects_overlap(self):
        first = sequence([event(timestamp=1)])
        second = sequence([event(timestamp=2)])
        frame = {"dataset_id": "D", "video_id": "video-1", "frame_index": 42}
        first["events"][0]["source_provenance"] = {"source_frames": [frame]}
        second["events"][0]["source_provenance"] = {"source_frames": [frame]}
        report = module.gate_behavior_sequences(data([first, second]))
        self.assertTrue(all("overlapping_source_records" in item["issue_codes"]
                            for item in report["quarantined_records"]))

    def test_different_subjects_do_not_share_source_identity(self):
        first = sequence([event(timestamp=1)], "cat-a")
        second = sequence([event(timestamp=1)], "cat-b")
        second["events"][0]["subject_id"] = "cat-b"
        frame = {"dataset_id": "D", "source_record_id": "rec-7"}
        first["events"][0]["source_provenance"] = {"source_frames": [frame]}
        second["events"][0]["source_provenance"] = {"source_frames": [frame]}
        report = module.gate_behavior_sequences(data([first, second]))
        self.assertEqual(report["summary"]["accepted_sequence_count"], 2)

    def test_invalid_threshold_rejected(self):
        with self.assertRaises(ValueError):
            module.gate_behavior_sequences(data([]), 101)

    def test_invalid_schema_rejected(self):
        with self.assertRaises(ValueError):
            module.gate_behavior_sequences({"schema": "wrong", "sequences": []})


if __name__ == "__main__":
    unittest.main()
