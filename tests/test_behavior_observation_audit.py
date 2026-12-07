import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "audit_behavior_observations.py"
spec = importlib.util.spec_from_file_location("behavior_quality_audit", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def event(name="approach_candidate", timestamp=1.0, subject="cat-a"):
    return {"event_candidate": name, "timestamp_seconds": timestamp,
            "subject_id": subject, "evidence": "Explicit test evidence."}


def payload(events=None):
    events = [event()] if events is None else events
    return {"schema": "digicat-behavior-sequences-1.0", "sequences": [
        {"subject_id": "cat-a", "event_count": len(events), "events": events,
         "ordered_event_names": [e["event_candidate"] for e in events]}
    ]}


class BehaviorObservationAuditTests(unittest.TestCase):
    def test_clean_data_passes(self):
        report = module.audit_behavior_sequences(payload())
        self.assertEqual(report["quality_status"], "structurally_clean")
        self.assertEqual(report["summary"]["error_count"], 0)
        self.assertEqual(report["summary"]["valid_event_ratio"], 1.0)

    def test_invalid_timestamp_is_error(self):
        report = module.audit_behavior_sequences(payload([event(timestamp=float("nan"))]))
        self.assertIn("invalid_timestamp", {i["code"] for i in report["issues"]})

    def test_negative_timestamp_is_error(self):
        report = module.audit_behavior_sequences(payload([event(timestamp=-1)]))
        self.assertIn("negative_timestamp", {i["code"] for i in report["issues"]})

    def test_backwards_time_is_warning(self):
        report = module.audit_behavior_sequences(payload([event(timestamp=2), event(timestamp=1)]))
        self.assertIn("non_monotonic_timestamp", {i["code"] for i in report["issues"]})

    def test_duplicate_event_same_time_is_warning(self):
        report = module.audit_behavior_sequences(payload([event(), event()]))
        self.assertIn("duplicate_event_at_timestamp", {i["code"] for i in report["issues"]})

    def test_subject_mismatch_is_error(self):
        report = module.audit_behavior_sequences(payload([event(subject="cat-b")]))
        self.assertIn("subject_id_mismatch", {i["code"] for i in report["issues"]})

    def test_missing_evidence_is_warning(self):
        item = event()
        item.pop("evidence")
        report = module.audit_behavior_sequences(payload([item]))
        self.assertIn("missing_evidence_note", {i["code"] for i in report["issues"]})

    def test_declared_count_mismatch_is_warning(self):
        data = payload()
        data["sequences"][0]["event_count"] = 9
        report = module.audit_behavior_sequences(data)
        self.assertIn("event_count_mismatch", {i["code"] for i in report["issues"]})

    def test_unknown_label_is_warning_not_silent_acceptance(self):
        report = module.audit_behavior_sequences(payload([event(name="guess")]))
        self.assertIn("unknown_event_label", {i["code"] for i in report["issues"]})

    def test_empty_event_sequence_is_warning(self):
        data = {"schema": "digicat-behavior-sequences-1.0",
                "sequences": [{"subject_id": "cat-a", "event_count": 0,
                               "events": [], "ordered_event_names": []}]}
        report = module.audit_behavior_sequences(data)
        self.assertIn("empty_event_sequence", {i["code"] for i in report["issues"]})

    def test_wrong_schema_rejected(self):
        with self.assertRaises(ValueError):
            module.audit_behavior_sequences({"schema": "wrong", "sequences": []})

    def test_invalid_sequence_reported(self):
        report = module.audit_behavior_sequences({"schema": "digicat-behavior-sequences-1.0", "sequences": [None]})
        self.assertEqual(report["summary"]["error_count"], 1)


if __name__ == "__main__":
    unittest.main()
