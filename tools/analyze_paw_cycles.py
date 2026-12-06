#!/usr/bin/env python3
"""Conservative paw-trajectory rhythm candidates from normalized 2D pose tracks.

Repeated speed peaks are a motion-pattern clue, not verified steps or gait labels.
"""
from __future__ import annotations
import argparse
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path

PAWS = ("left_front_paw", "right_front_paw", "left_back_paw", "right_back_paw")


def _timestamp(record, fps):
    value = record.get("timestamp_seconds")
    if value is not None:
        try:
            value = float(value)
            return value if math.isfinite(value) else None
        except (TypeError, ValueError):
            return None
    frame = record.get("frame_index")
    try:
        frame = float(frame)
        return frame / fps if fps and math.isfinite(frame) else None
    except (TypeError, ValueError):
        return None


def analyze_paw_cycles(payload, fps=None, max_gap=0.5, min_speed=0.03,
                       min_peaks=3, max_interval_cv=0.35):
    if not isinstance(payload, dict) or not isinstance(payload.get("records"), list):
        raise ValueError("payload must contain a records list")
    if fps is not None and (not math.isfinite(fps) or fps <= 0):
        raise ValueError("fps must be positive and finite")
    if not math.isfinite(max_gap) or max_gap <= 0:
        raise ValueError("max_gap must be positive and finite")
    if not math.isfinite(min_speed) or min_speed < 0:
        raise ValueError("min_speed must be finite and non-negative")
    if min_peaks < 3:
        raise ValueError("min_peaks must be at least 3")

    tracks = defaultdict(list)
    for record in payload["records"]:
        if not isinstance(record, dict):
            continue
        subject = str(record.get("subject_id", "unknown"))
        time = _timestamp(record, fps)
        if time is None:
            continue
        points = record.get("keypoints") or {}
        for paw in PAWS:
            point = points.get(paw) if isinstance(points, dict) else None
            if not isinstance(point, dict):
                continue
            try:
                x, y = float(point["x"]), float(point["y"])
                confidence = float(point.get("confidence", 1))
            except (KeyError, TypeError, ValueError):
                continue
            if all(math.isfinite(v) for v in (x, y, confidence)) and confidence > 0 and 0 <= x <= 1 and 0 <= y <= 1:
                tracks[(subject, paw)].append((time, x, y))

    results = []
    for (subject, paw), samples in sorted(tracks.items()):
        # Collapse duplicate timestamps deterministically; never join different subjects.
        by_time = {}
        for sample in samples:
            by_time.setdefault(sample[0], sample)
        samples = [by_time[t] for t in sorted(by_time)]
        speeds = []
        for previous, current in zip(samples, samples[1:]):
            dt = current[0] - previous[0]
            if 0 < dt <= max_gap:
                speed = math.hypot(current[1]-previous[1], current[2]-previous[2]) / dt
                speeds.append((current[0], speed))
            else:
                speeds.append((current[0], None))

        # A peak must be a strict local maximum and clear the configured speed floor.
        peaks = []
        for i in range(1, len(speeds)-1):
            left, current, right = speeds[i-1][1], speeds[i][1], speeds[i+1][1]
            if left is not None and current is not None and right is not None:
                if current >= min_speed and current > left and current >= right:
                    peaks.append(speeds[i][0])
        intervals = [b-a for a, b in zip(peaks, peaks[1:])]
        mean_interval = statistics.mean(intervals) if intervals else None
        interval_cv = (statistics.pstdev(intervals) / mean_interval
                       if len(intervals) >= 2 and mean_interval else None)
        enough = len(samples) >= 7 and len(peaks) >= min_peaks and interval_cv is not None
        repetitive = enough and interval_cv <= max_interval_cv
        if repetitive:
            label = "repetitive_paw_motion_candidate"
            reason = "Repeated local paw-speed peaks have relatively consistent intervals."
        elif len(samples) < 7 or len(peaks) < min_peaks:
            label = "insufficient_data"
            reason = "Not enough continuous paw samples or repeated speed peaks."
        else:
            label = "non_periodic_or_unclear"
            reason = "Peak intervals are too irregular for this simple periodicity rule."

        results.append({
            "subject_id": subject,
            "paw": paw,
            "sample_count": len(samples),
            "valid_speed_interval_count": sum(v is not None for _, v in speeds),
            "speed_peak_count": len(peaks),
            "peak_times_seconds": [round(t, 6) for t in peaks],
            "mean_peak_interval_seconds": round(mean_interval, 6) if mean_interval else None,
            "peak_interval_coefficient_of_variation": round(interval_cv, 6) if interval_cv is not None else None,
            "motion_pattern_candidate": label,
            "rule_explanation": reason,
            "is_trained_prediction": False
        })

    return {
        "schema": "digicat-paw-rhythm-candidates-1.0",
        "track_count": len(results),
        "tracks": results,
        "thresholds": {"max_gap_seconds": max_gap, "min_speed_normalized_per_second": min_speed,
                       "min_speed_peaks": min_peaks, "max_peak_interval_cv": max_interval_cv},
        "limitations": [
            "Repeated image-space paw-speed peaks are not verified steps, walking, or running.",
            "Camera motion, viewpoint, occlusion, tracking swaps, and frame-rate changes can distort trajectories.",
            "The rule uses 2D image coordinates and does not estimate 3D paw contact or ground reaction forces.",
            "A periodic pattern in one paw alone cannot establish a full gait cycle or gait type.",
            "No emotions, intentions, pain, health state, or neural activity are inferred.",
            "This is an explainable heuristic, not a trained or empirically validated classifier."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-paw-rhythm.json"))
    parser.add_argument("--fps", type=float, default=None,
                        help="Use only when source frame_index values need conversion to seconds.")
    parser.add_argument("--max-gap", type=float, default=0.5)
    parser.add_argument("--min-speed", type=float, default=0.03)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    result = analyze_paw_cycles(payload, fps=args.fps, max_gap=args.max_gap,
                                min_speed=args.min_speed)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Analyzed {result['track_count']} paw tracks -> {args.output}")


if __name__ == "__main__":
    main()
