#!/usr/bin/env python3
"""Explainable, conservative motion-state labels from DIGI-CAT temporal pose features.

These are image-motion heuristics, not a trained ethogram classifier.
"""
from __future__ import annotations
import argparse, json, math
from pathlib import Path


def classify_motion(payload, stationary_below=0.015, rapid_above=0.18):
    if not (math.isfinite(stationary_below) and math.isfinite(rapid_above)
            and 0 <= stationary_below < rapid_above):
        raise ValueError("thresholds must be finite and satisfy 0 <= stationary_below < rapid_above")
    records = payload.get("records")
    if not isinstance(records, list):
        raise ValueError("payload must contain a records list")
    output = []
    for record in records:
        motion = record.get("motion") or {}
        speed = motion.get("normalized_speed_per_second")
        valid = motion.get("valid") is True and isinstance(speed, (int, float)) and math.isfinite(float(speed))
        if not valid:
            label, reason = "insufficient_data", "No valid temporal displacement measurement."
        elif speed <= stationary_below:
            label, reason = "stationary_like", "Measured image-center speed is below the configured threshold."
        elif speed >= rapid_above:
            label, reason = "rapid_image_motion", "Measured image-center speed is above the configured threshold."
        else:
            label, reason = "locomotion_like", "Measured image-center speed is between configured thresholds."
        output.append({
            "record_id": record.get("record_id", "unknown"),
            "subject_id": record.get("subject_id", "unknown"),
            "timestamp_seconds": record.get("timestamp_seconds"),
            "motion_state_candidate": label,
            "measured_normalized_speed_per_second": round(float(speed), 6) if valid else None,
            "rule_explanation": reason,
            "is_trained_prediction": False
        })
    return {
        "schema": "digicat-motion-state-candidates-1.0",
        "record_count": len(output),
        "records": output,
        "thresholds": {"stationary_below": stationary_below, "rapid_above": rapid_above},
        "limitations": [
            "Labels are transparent speed-threshold heuristics, not machine-learning predictions.",
            "Camera movement, zoom, perspective, tracking errors, and scene cuts can change image-space speed.",
            "Stationary-like does not mean resting or sleeping; rapid image motion does not prove running or jumping.",
            "This version cannot reliably identify walking, running, sitting, lying, grooming, eating, or play.",
            "Do not infer emotion, intention, health, or neural activity from these labels."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-motion-candidates.json"))
    parser.add_argument("--stationary-below", type=float, default=0.015)
    parser.add_argument("--rapid-above", type=float, default=0.18)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    result = classify_motion(payload, args.stationary_below, args.rapid_above)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Classified {result['record_count']} records -> {args.output}")


if __name__ == "__main__":
    main()
