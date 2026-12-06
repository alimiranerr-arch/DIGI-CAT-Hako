#!/usr/bin/env python3
"""Compare simultaneous paw-speed signals within each tracked cat.

Correlations are descriptive image-space coordination proxies, not gait diagnoses.
"""
from __future__ import annotations
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

PAWS = ("left_front_paw", "right_front_paw", "left_back_paw", "right_back_paw")
PAW_PAIRS = (
    ("left_front_paw", "right_front_paw"),
    ("left_back_paw", "right_back_paw"),
    ("left_front_paw", "left_back_paw"),
    ("right_front_paw", "right_back_paw"),
    ("left_front_paw", "right_back_paw"),
    ("right_front_paw", "left_back_paw"),
)


def _time(record, fps):
    value = record.get("timestamp_seconds")
    if value is not None:
        try:
            result = float(value)
            return result if math.isfinite(result) else None
        except (TypeError, ValueError):
            return None
    try:
        frame = float(record.get("frame_index"))
        return frame / fps if fps and math.isfinite(frame) else None
    except (TypeError, ValueError):
        return None


def _correlation(a, b):
    mean_a, mean_b = sum(a) / len(a), sum(b) / len(b)
    da, db = [v - mean_a for v in a], [v - mean_b for v in b]
    denom = math.sqrt(sum(v*v for v in da) * sum(v*v for v in db))
    if denom <= 1e-15:
        return None
    return sum(x*y for x, y in zip(da, db)) / denom


def analyze_paw_coordination(payload, fps=None, max_gap=0.5, min_samples=8,
                             strong_correlation=0.65):
    if not isinstance(payload, dict) or not isinstance(payload.get("records"), list):
        raise ValueError("payload must contain a records list")
    if fps is not None and (not math.isfinite(fps) or fps <= 0):
        raise ValueError("fps must be positive and finite")
    if not math.isfinite(max_gap) or max_gap <= 0:
        raise ValueError("max_gap must be positive and finite")
    if min_samples < 4:
        raise ValueError("min_samples must be at least 4")
    if not math.isfinite(strong_correlation) or not 0 < strong_correlation <= 1:
        raise ValueError("strong_correlation must be in (0, 1]")

    points = defaultdict(lambda: defaultdict(dict))
    for record in payload["records"]:
        if not isinstance(record, dict):
            continue
        t = _time(record, fps)
        if t is None:
            continue
        subject = str(record.get("subject_id", "unknown"))
        keypoints = record.get("keypoints") or {}
        if not isinstance(keypoints, dict):
            continue
        for paw in PAWS:
            p = keypoints.get(paw)
            if not isinstance(p, dict):
                continue
            try:
                x, y = float(p["x"]), float(p["y"])
                confidence = float(p.get("confidence", 1))
            except (KeyError, TypeError, ValueError):
                continue
            if all(math.isfinite(v) for v in (x, y, confidence)) and confidence > 0 and 0 <= x <= 1 and 0 <= y <= 1:
                points[subject][paw][t] = (x, y)

    output = []
    for subject in sorted(points):
        speed_signals = {}
        for paw in PAWS:
            samples = sorted(points[subject][paw].items())
            signal = {}
            for (t0, p0), (t1, p1) in zip(samples, samples[1:]):
                dt = t1 - t0
                if 0 < dt <= max_gap:
                    signal[t1] = math.hypot(p1[0]-p0[0], p1[1]-p0[1]) / dt
            speed_signals[paw] = signal

        for paw_a, paw_b in PAW_PAIRS:
            common = sorted(set(speed_signals[paw_a]) & set(speed_signals[paw_b]))
            a = [speed_signals[paw_a][t] for t in common]
            b = [speed_signals[paw_b][t] for t in common]
            corr = _correlation(a, b) if len(common) >= min_samples else None
            if corr is None:
                label = "insufficient_data_or_constant_signal"
                explanation = "Not enough paired speed samples, or one signal has no measurable variation."
            elif corr >= strong_correlation:
                label = "positive_speed_coupling_candidate"
                explanation = "The two image-space paw-speed signals vary together in this clip."
            elif corr <= -strong_correlation:
                label = "opposing_speed_variation_candidate"
                explanation = "The two image-space paw-speed signals vary in opposite directions in this clip."
            else:
                label = "weak_or_unclear_coupling"
                explanation = "The measured correlation does not cross the configured strong-coupling threshold."
            output.append({
                "subject_id": subject,
                "paw_a": paw_a,
                "paw_b": paw_b,
                "paired_sample_count": len(common),
                "correlation": round(corr, 6) if corr is not None else None,
                "coordination_candidate": label,
                "rule_explanation": explanation,
                "is_trained_prediction": False
            })

    return {
        "schema": "digicat-paw-coordination-1.0",
        "pair_count": len(output),
        "pairs": output,
        "thresholds": {"max_gap_seconds": max_gap, "minimum_paired_samples": min_samples,
                       "strong_absolute_correlation": strong_correlation},
        "limitations": [
            "Correlation of paw-speed magnitudes is not a validated measure of gait or neural coordination.",
            "Image-space speed is affected by camera movement, viewpoint, perspective, and tracking errors.",
            "Only simultaneous timestamp matches are compared; irregular sampling and occlusion reduce usable data.",
            "Positive correlation does not prove paws move in the same direction; negative correlation does not prove alternating steps.",
            "A single clip cannot establish a stable individual movement pattern.",
            "No emotion, intention, pain, health state, or neural activity is inferred."
        ]
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("digicat-paw-coordination.json"))
    parser.add_argument("--fps", type=float, default=None)
    parser.add_argument("--max-gap", type=float, default=0.5)
    parser.add_argument("--min-samples", type=int, default=8)
    parser.add_argument("--strong-correlation", type=float, default=0.65)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    result = analyze_paw_coordination(payload, fps=args.fps, max_gap=args.max_gap,
                                      min_samples=args.min_samples,
                                      strong_correlation=args.strong_correlation)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Analyzed {result['pair_count']} paw pairs -> {args.output}")


if __name__ == "__main__":
    main()
