#!/usr/bin/env python3
"""Build an auditable per-subject memory of repeated observed event transitions.

This is an offline descriptive pattern counter, not a biological learning model.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from collections import Counter, defaultdict
from pathlib import Path


def _source_record_keys(sequence):
    """Return stable, subject-scoped source-frame keys when provenance exists."""
    subject = str(sequence.get("subject_id", "unknown"))
    keys = set()
    events = sequence.get("events", [])
    for event in events if isinstance(events, list) else []:
        if not isinstance(event, dict):
            continue
        provenance = event.get("source_provenance")
        frames = provenance.get("source_frames", []) if isinstance(provenance, dict) else []
        for frame in frames:
            if not isinstance(frame, dict):
                continue
            dataset = frame.get("dataset_id", "")
            video = frame.get("video_id") or frame.get("video_filename") or ""
            record_id = frame.get("source_record_id")
            frame_index = frame.get("frame_index")
            if record_id is not None:
                identity = {"dataset_id": dataset, "source_record_id": record_id}
            elif video and isinstance(frame_index, int) and not isinstance(frame_index, bool):
                identity = {"dataset_id": dataset, "video": video, "frame_index": frame_index}
            else:
                continue
            keys.add(json.dumps({"subject_id": subject, **identity}, sort_keys=True, ensure_ascii=False, separators=(",", ":")))
    return keys


def learn_behavior_patterns(payload, min_support=2):
    if not isinstance(payload, dict) or not isinstance(payload.get("sequences"), list):
        raise ValueError("payload must contain a sequences list")
    if not isinstance(min_support, int) or isinstance(min_support, bool) or min_support < 1:
        raise ValueError("min_support must be a positive integer")

    memories = []
    all_source_keys = set()
    for sequence in payload["sequences"]:
        if not isinstance(sequence, dict):
            continue
        subject = str(sequence.get("subject_id", "unknown"))
        all_source_keys.update(_source_record_keys(sequence))
        events = sequence.get("events", [])
        if not isinstance(events, list):
            continue
        ordered = []
        for event in events:
            if not isinstance(event, dict):
                continue
            name = event.get("event_candidate")
            timestamp = event.get("timestamp_seconds")
            if not isinstance(name, str) or not name:
                continue
            try:
                timestamp = float(timestamp)
            except (TypeError, ValueError):
                continue
            if not math.isfinite(timestamp):
                continue
            ordered.append((timestamp, name))
        ordered.sort(key=lambda item: item[0])

        transitions = Counter()
        transition_times = defaultdict(list)
        event_counts = Counter(name for _, name in ordered)
        for (previous_time, previous), (current_time, current) in zip(ordered, ordered[1:]):
            key = (previous, current)
            transitions[key] += 1
            # Attribute each transition to the time its destination event occurred.
            transition_times[key].append(current_time)

        learned = []
        for (previous, current), count in sorted(transitions.items()):
            if count >= min_support:
                times = transition_times[(previous, current)]
                learned.append({
                    "from_event": previous,
                    "to_event": current,
                    "observed_count": count,
                    "first_observed_at": min(times),
                    "last_observed_at": max(times),
                    "support_threshold": min_support,
                    "status": "repeated_observation"
                })

        last_event = ordered[-1][1] if ordered else None
        next_candidates = [
            item for item in learned if item["from_event"] == last_event
        ]
        next_candidates.sort(key=lambda item: (-item["observed_count"], item["to_event"]))

        memories.append({
            "subject_id": subject,
            "source_record_keys": sorted(_source_record_keys(sequence)),
            "observation_count": len(ordered),
            "last_observation_at": ordered[-1][0] if ordered else None,
            "event_counts": dict(sorted(event_counts.items())),
            "repeated_transitions": learned,
            "last_observed_event": last_event,
            "next_event_candidates": [
                {"event_candidate": item["to_event"], "observed_count": item["observed_count"]}
                for item in next_candidates
            ]
        })

    fingerprint = hashlib.sha256(json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()
    return {
        "schema": "digicat-observed-pattern-memory-1.0",
        "source_batch_fingerprints": [fingerprint],
        "source_record_keys": sorted(all_source_keys),
        "memory_type": "per-subject descriptive transition counts",
        "minimum_repetitions": min_support,
        "subject_count": len(memories),
        "memories": memories,
        "limitations": [
            "This summarizes repeated labels in the supplied annotations; it does not learn a cat's biological memory.",
            "A next-event candidate is a historical frequency, not a guaranteed prediction or causal rule.",
            "Candidate labels inherit the uncertainty and annotation quality of their source data.",
            "Source-frame keys are retained when supplied; partial-overlap checks require stable source identifiers.",
            "Subjects are kept separate; identity errors in source tracking contaminate the corresponding memory.",
            "No emotions, intentions, needs, or neural states are inferred."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-observed-pattern-memory.json"))
    parser.add_argument("--min-support", type=int, default=2)
    args = parser.parse_args()
    result = learn_behavior_patterns(
        json.loads(args.input.read_text(encoding="utf-8")),
        min_support=args.min_support
    )
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Built descriptive memories for {result['subject_count']} subjects -> {args.output}")


if __name__ == "__main__":
    main()
