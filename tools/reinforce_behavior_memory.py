#!/usr/bin/env python3
"""Reinforce an observed pattern memory with a NEW, non-overlapping observation batch."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path


def _payload_fingerprint(payload):
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _source_fingerprints(payload):
    values = payload.get("source_batch_fingerprints")
    if values is None:
        # Backward compatibility: old memories have no source provenance.
        return {_payload_fingerprint(payload)}
    if not isinstance(values, list) or any(
        not isinstance(value, str) or len(value) != 64 or
        any(char not in "0123456789abcdef" for char in value)
        for value in values
    ):
        raise ValueError("source_batch_fingerprints must contain SHA-256 hex digests")
    return set(values)


def reinforce_behavior_memory(existing, new_batch):
    schema = "digicat-observed-pattern-memory-1.0"
    for label, payload in (("existing", existing), ("new_batch", new_batch)):
        if not isinstance(payload, dict) or payload.get("schema") != schema or not isinstance(payload.get("memories"), list):
            raise ValueError(f"{label} must be a valid {schema} object")

    existing_fingerprints = _source_fingerprints(existing)
    incoming_fingerprints = _source_fingerprints(new_batch)
    duplicates = existing_fingerprints.intersection(incoming_fingerprints)
    if duplicates:
        raise ValueError("This observation batch has already been applied; duplicate evidence was not counted")
    combined_fingerprints = sorted(existing_fingerprints.union(incoming_fingerprints))

    def source_keys(payload):
        values = payload.get("source_record_keys", [])
        if not isinstance(values, list) or any(not isinstance(value, str) for value in values):
            raise ValueError("source_record_keys must be a list of strings")
        for memory in payload["memories"]:
            if not isinstance(memory, dict):
                continue
            local = memory.get("source_record_keys", [])
            if not isinstance(local, list) or any(not isinstance(value, str) for value in local):
                raise ValueError("memory source_record_keys must be a list of strings")
            values = values + local
        return set(values)

    existing_source_keys = source_keys(existing)
    incoming_source_keys = source_keys(new_batch)
    partial_overlap = existing_source_keys.intersection(incoming_source_keys)
    if partial_overlap:
        raise ValueError("Incoming batch reuses {} source frame(s) already in memory; partial duplicate evidence was not counted".format(len(partial_overlap)))
    combined_source_keys = sorted(existing_source_keys.union(incoming_source_keys))

    combined = {}
    for payload in (existing, new_batch):
        for memory in payload["memories"]:
            if not isinstance(memory, dict):
                continue
            subject = str(memory.get("subject_id", "unknown"))
            target = combined.setdefault(subject, {
                "subject_id": subject, "source_record_keys": [], "observation_count": 0, "last_observation_at": None,
                "event_counts": {}, "transitions": {}, "last_event": None
            })
            count = memory.get("observation_count", 0)
            if not isinstance(count, int) or isinstance(count, bool) or count < 0:
                raise ValueError("observation_count must be a non-negative integer")
            target["source_record_keys"] = sorted(set(target["source_record_keys"]).union(memory.get("source_record_keys", [])))
            target["observation_count"] += count
            last_at = memory.get("last_observation_at")
            if last_at is not None:
                if not isinstance(last_at, (int, float)) or isinstance(last_at, bool) or not math.isfinite(last_at):
                    raise ValueError("last_observation_at must be finite")
                if target["last_observation_at"] is None or last_at >= target["last_observation_at"]:
                    target["last_observation_at"] = float(last_at)
                    target["last_event"] = memory.get("last_observed_event")
            for event, event_count in memory.get("event_counts", {}).items():
                if not isinstance(event_count, int) or isinstance(event_count, bool) or event_count < 0:
                    raise ValueError("event counts must be non-negative integers")
                target["event_counts"][event] = target["event_counts"].get(event, 0) + event_count
            for transition in memory.get("repeated_transitions", []):
                if not isinstance(transition, dict):
                    continue
                source, destination = transition.get("from_event"), transition.get("to_event")
                amount = transition.get("observed_count")
                first_seen, last_seen = transition.get("first_observed_at"), transition.get("last_observed_at")
                if not isinstance(source, str) or not source or not isinstance(destination, str) or not destination:
                    raise ValueError("transition labels must be non-empty strings")
                if not isinstance(amount, int) or isinstance(amount, bool) or amount < 1:
                    raise ValueError("transition observed_count must be a positive integer")
                for timestamp in (first_seen, last_seen):
                    if not isinstance(timestamp, (int, float)) or isinstance(timestamp, bool) or not math.isfinite(timestamp):
                        raise ValueError("transition timestamps must be finite")
                if last_seen < first_seen:
                    raise ValueError("last_observed_at cannot precede first_observed_at")
                key = (source, destination)
                prior = target["transitions"].get(key)
                if prior is None:
                    target["transitions"][key] = {
                        "from_event": source, "to_event": destination, "observed_count": amount,
                        "first_observed_at": float(first_seen), "last_observed_at": float(last_seen)
                    }
                else:
                    prior["observed_count"] += amount
                    prior["first_observed_at"] = min(prior["first_observed_at"], float(first_seen))
                    prior["last_observed_at"] = max(prior["last_observed_at"], float(last_seen))

    memories = []
    for subject in sorted(combined):
        item = combined[subject]
        transitions = sorted(item["transitions"].values(), key=lambda x: (x["from_event"], x["to_event"]))
        for transition in transitions:
            transition.update({"support_threshold": 1, "status": "combined_observation"})
        candidates = [x for x in transitions if x["from_event"] == item["last_event"]]
        candidates.sort(key=lambda x: (-x["observed_count"], x["to_event"]))
        memories.append({
            "subject_id": subject, "source_record_keys": item["source_record_keys"],
            "observation_count": item["observation_count"],
            "last_observation_at": item["last_observation_at"],
            "event_counts": dict(sorted(item["event_counts"].items())),
            "repeated_transitions": transitions, "last_observed_event": item["last_event"],
            "next_event_candidates": [
                {"event_candidate": x["to_event"], "observed_count": x["observed_count"]}
                for x in candidates
            ]
        })
    return {
        "schema": schema, "memory_type": "per-subject descriptive transition counts with reinforced evidence",
        "source_batch_fingerprints": combined_fingerprints,
        "source_record_keys": combined_source_keys,
        "minimum_repetitions": min(existing.get("minimum_repetitions", 1), new_batch.get("minimum_repetitions", 1)),
        "subject_count": len(memories), "memories": memories,
        "limitations": [
            "SHA-256 source-batch fingerprints reject exact repeated batches before counts are combined.",
            "Legacy memories without source fingerprints can only be checked against an identical legacy payload; earlier partial overlaps cannot be detected.",
            "Stable source-frame keys detect partial overlap across batches; batches without such identifiers still rely on exact batch fingerprints.",
            "This reinforces annotation counts, not a cat's biological memory or neural connections.",
            "Transition frequencies are descriptive and do not establish causation or guarantee future behavior.",
            "Subjects remain separate; source identity errors can still contaminate a subject's record.",
            "No emotions, intentions, needs, or neural states are inferred."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("existing", type=Path)
    parser.add_argument("new_batch", type=Path, help="A new, non-overlapping observation batch")
    parser.add_argument("--output", type=Path, default=Path("digicat-reinforced-pattern-memory.json"))
    args = parser.parse_args()
    result = reinforce_behavior_memory(
        json.loads(args.existing.read_text(encoding="utf-8")),
        json.loads(args.new_batch.read_text(encoding="utf-8"))
    )
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Reinforced memory for {result['subject_count']} subjects -> {args.output}")


if __name__ == "__main__":
    main()
