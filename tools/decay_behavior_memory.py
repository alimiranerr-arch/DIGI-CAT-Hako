#!/usr/bin/env python3
"""Apply transparent time decay to observed pattern support without deleting evidence.

This is a mathematical confidence-weighting layer, not animal memory or forgetting.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path


def decay_behavior_memory(payload, half_life_seconds=86400.0,
                          minimum_effective_support=1.0, as_of=None):
    if not isinstance(payload, dict) or payload.get("schema") != "digicat-observed-pattern-memory-1.0":
        raise ValueError("input must be digicat-observed-pattern-memory-1.0")
    if not isinstance(half_life_seconds, (int, float)) or isinstance(half_life_seconds, bool) or not math.isfinite(half_life_seconds) or half_life_seconds <= 0:
        raise ValueError("half_life_seconds must be a finite positive number")
    if not isinstance(minimum_effective_support, (int, float)) or isinstance(minimum_effective_support, bool) or not math.isfinite(minimum_effective_support) or minimum_effective_support <= 0:
        raise ValueError("minimum_effective_support must be a finite positive number")
    if as_of is not None and (not isinstance(as_of, (int, float)) or isinstance(as_of, bool) or not math.isfinite(as_of)):
        raise ValueError("as_of must be a finite timestamp")

    result = {
        "schema": "digicat-decayed-pattern-memory-1.0",
        "memory_type": "time-decayed descriptive evidence; raw counts retained",
        "decay_model": "exponential half-life",
        "half_life_seconds": float(half_life_seconds),
        "minimum_effective_support": float(minimum_effective_support),
        "as_of": float(as_of) if as_of is not None else "per-subject latest observation",
        "subject_count": 0,
        "memories": [],
        "limitations": [
            "Decay changes only effective evidence scores; original observed counts and timestamps are retained.",
            "A forgotten_candidate is a configurable software threshold, not proof that an animal forgot anything.",
            "The default reference time is each subject's latest timestamp in the supplied data, not the computer's current clock.",
            "The model assumes exponential decay for convenience; its half-life is not biologically calibrated.",
            "This process does not infer emotions, intentions, neural activity, or future behavior."
        ]
    }

    for memory in payload.get("memories", []):
        if not isinstance(memory, dict):
            continue
        subject_last = memory.get("last_observation_at")
        reference_time = float(as_of) if as_of is not None else subject_last
        if reference_time is not None:
            if not isinstance(reference_time, (int, float)) or isinstance(reference_time, bool) or not math.isfinite(reference_time):
                raise ValueError("subject last_observation_at must be a finite timestamp")
            reference_time = float(reference_time)

        transitions = []
        for transition in memory.get("repeated_transitions", []):
            if not isinstance(transition, dict):
                continue
            count = transition.get("observed_count")
            last_seen = transition.get("last_observed_at")
            first_seen = transition.get("first_observed_at")
            if not isinstance(count, int) or isinstance(count, bool) or count < 1:
                raise ValueError("transition observed_count must be a positive integer")
            for label, timestamp in (("first_observed_at", first_seen), ("last_observed_at", last_seen)):
                if not isinstance(timestamp, (int, float)) or isinstance(timestamp, bool) or not math.isfinite(timestamp):
                    raise ValueError(f"transition {label} must be a finite timestamp")
            if reference_time is None:
                age = 0.0
            else:
                age = max(0.0, reference_time - float(last_seen))
            effective = count * math.exp(-math.log(2.0) * age / float(half_life_seconds))
            if effective >= minimum_effective_support:
                status = "active"
            elif effective >= minimum_effective_support / 2.0:
                status = "fading"
            else:
                status = "forgotten_candidate"
            # Copy all source fields before adding derived fields; raw evidence remains auditable.
            transitions.append({
                **transition,
                "age_seconds": age,
                "effective_support": round(effective, 8),
                "decay_status": status
            })

        transitions.sort(key=lambda item: (-item["effective_support"], item["from_event"], item["to_event"]))
        result["memories"].append({
            "subject_id": memory.get("subject_id", "unknown"),
            "reference_time": reference_time,
            "observation_count": memory.get("observation_count", 0),
            "raw_repeated_transition_count": len(transitions),
            "active_transition_count": sum(item["decay_status"] == "active" for item in transitions),
            "fading_transition_count": sum(item["decay_status"] == "fading" for item in transitions),
            "forgotten_candidate_count": sum(item["decay_status"] == "forgotten_candidate" for item in transitions),
            "transitions": transitions
        })
    result["subject_count"] = len(result["memories"])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-decayed-pattern-memory.json"))
    parser.add_argument("--half-life-seconds", type=float, default=86400.0)
    parser.add_argument("--minimum-effective-support", type=float, default=1.0)
    parser.add_argument("--as-of", type=float, help="Optional reference timestamp for reproducible future-time simulations")
    args = parser.parse_args()
    result = decay_behavior_memory(
        json.loads(args.input.read_text(encoding="utf-8")),
        half_life_seconds=args.half_life_seconds,
        minimum_effective_support=args.minimum_effective_support,
        as_of=args.as_of
    )
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Decayed {sum(m['raw_repeated_transition_count'] for m in result['memories'])} transitions for {result['subject_count']} subjects -> {args.output}")


if __name__ == "__main__":
    main()
