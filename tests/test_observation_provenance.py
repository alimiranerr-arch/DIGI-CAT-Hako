import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "attach_observation_provenance.py"
spec = importlib.util.spec_from_file_location("observation_provenance", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def sequence(events):
    return {"schema": "digicat-behavior-sequences-1.0",
            "sequences": [{"subject_id": "cat-a", "events": events}]}


def event(name="approach_candidate", timestamp=1.0):
    return {"event_candidate": name, "timestamp_seconds": timestamp}


def record(timestamp, **extra):
    result = {"subject_id": "cat-a", **extra}
    if timestamp is not None:
        result["timestamp_seconds"] = timestamp
    return result


class ObservationProvenanceTests(unittest.TestCase):
    def test_links_current_and_previous_source_frames(self):
        records = {"records": [
            record(0.9, dataset_id="CRCD", video_id="v1", frame_index=27),
            record(1.0, dataset_id="CRCD", video_id="v1", frame_index=30,
                   source_record_id="r30", annotation_confidence=0.8)
        ]}
        result = module.attach_observation_provenance(sequence([event()]), records)
        provenance = result["sequences"][0]["events"][0]["source_provenance"]
        self.assertEqual(provenance["status"], "linked")
        self.assertEqual(len(provenance["source_frames"]), 2)
        self.assertEqual(provenance["source_frames"][-1]["source_record_id"], "r30")

    def test_contact_links_only_current_frame(self):
        records = {"records": [record(0.9, frame_index=27), record(1.0, frame_index=30)]}
        result = module.attach_observation_provenance(
            sequence([event("contact_observed")]), records)
        frames = result["sequences"][0]["events"][0]["source_provenance"]["source_frames"]
        self.assertEqual(len(frames), 1)

    def test_missing_provenance_is_explicit(self):
        result = module.attach_observation_provenance(sequence([event()]), {"records": []})
        provenance = result["sequences"][0]["events"][0]["source_provenance"]
        self.assertEqual(provenance["status"], "missing")
        self.assertEqual(provenance["source_frames"], [])

    def test_subjects_are_not_mixed(self):
        records = {"records": [record(1.0, frame_index=30),
                               {"subject_id": "cat-b", "timestamp_seconds": 1.0,
                                "dataset_id": "other"}]}
        result = module.attach_observation_provenance(sequence([event()]), records)
        frames = result["sequences"][0]["events"][0]["source_provenance"]["source_frames"]
        self.assertNotIn("dataset_id", frames[0])

    def test_frame_index_can_be_converted_with_fps(self):
        records = {"records": [record(None, frame_index=30, dataset_id="D")]}
        result = module.attach_observation_provenance(
            sequence([event(timestamp=1.0)]), records, fps=30)
        self.assertEqual(result["provenance_summary"]["linked_event_count"], 1)

    def test_confidence_values_are_range_checked(self):
        records = {"records": [record(1.0, annotation_confidence=1.7,
                                      pose_mean_confidence=0.92)]}
        result = module.attach_observation_provenance(sequence([event()]), records)
        frame = result["sequences"][0]["events"][0]["source_provenance"]["source_frames"][0]
        self.assertNotIn("annotation_confidence", frame)
        self.assertEqual(frame["pose_mean_confidence"], 0.92)

    def test_unmatched_events_are_counted(self):
        result = module.attach_observation_provenance(
            sequence([event(timestamp=1), event(timestamp=2)]),
            {"records": [record(1.0, frame_index=30)]})
        self.assertEqual(result["provenance_summary"]["linked_event_count"], 1)
        self.assertEqual(result["provenance_summary"]["missing_provenance_event_count"], 1)

    def test_invalid_parameters_rejected(self):
        with self.assertRaises(ValueError):
            module.attach_observation_provenance(sequence([]), {"records": []}, fps=0)
        with self.assertRaises(ValueError):
            module.attach_observation_provenance(sequence([]), {"records": []}, tolerance=-1)


if __name__ == "__main__":
    unittest.main()
