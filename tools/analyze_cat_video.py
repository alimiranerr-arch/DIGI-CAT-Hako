#!/usr/bin/env python3
"""Extract conservative visual motion features from a user-supplied cat video.

Requires: pip install opencv-python
No model weights, network calls, face recognition, emotion inference or cat identity
recognition are used. Motion is a scene-level visual signal, not proof of cat motion.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path


def normalize_motion(mean_absolute_difference: float) -> float:
    """Map 8-bit frame difference to a bounded visual stimulation proxy."""
    if not math.isfinite(mean_absolute_difference):
        raise ValueError("motion difference must be finite")
    return max(0.0, min(1.0, mean_absolute_difference / 48.0))


def frame_record(timestamp_seconds: float, mean_difference: float, mean_brightness: float) -> dict:
    return {
        "timestampSeconds": round(float(timestamp_seconds), 3),
        "visualMotion": normalize_motion(float(mean_difference)),
        "sceneBrightness": max(0.0, min(1.0, float(mean_brightness) / 255.0)),
        "stimuli": {
            "visual": normalize_motion(float(mean_difference)),
            "sound": None,
            "touch": None,
            "smell": None,
            "balance": None,
        },
        "interpretation": "scene-level frame change only; not cat-specific motion or an inferred internal state",
    }


def analyze_video(video_path: str, sample_fps: float = 2.0, max_width: int = 640) -> dict:
    try:
        import cv2
    except ImportError as exc:
        raise RuntimeError("OpenCV is required. Install with: pip install opencv-python") from exc
    path = Path(video_path)
    if not path.is_file():
        raise FileNotFoundError(f"Video file not found: {path}")
    if not math.isfinite(sample_fps) or sample_fps <= 0:
        raise ValueError("sample_fps must be positive")
    if max_width < 64:
        raise ValueError("max_width must be at least 64")
    capture = cv2.VideoCapture(str(path))
    if not capture.isOpened():
        raise ValueError(f"Could not open video: {path}")
    source_fps = capture.get(cv2.CAP_PROP_FPS) or 0.0
    frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    interval = 1.0 / sample_fps
    next_sample = 0.0
    previous = None
    records = []
    index = 0
    try:
        while True:
            ok, frame = capture.read()
            if not ok:
                break
            timestamp = (index / source_fps) if source_fps > 0 else float(capture.get(cv2.CAP_PROP_POS_MSEC) / 1000.0)
            index += 1
            if timestamp + 1e-9 < next_sample:
                continue
            scale = min(1.0, max_width / max(1, frame.shape[1]))
            if scale < 1.0:
                frame = cv2.resize(frame, (int(frame.shape[1] * scale), int(frame.shape[0] * scale)))
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            brightness = float(gray.mean())
            difference = float(cv2.absdiff(gray, previous).mean()) if previous is not None else 0.0
            records.append(frame_record(timestamp, difference, brightness))
            previous = gray
            next_sample = timestamp + interval
    finally:
        capture.release()
    if not records:
        raise ValueError("No decodable video frames were found")
    return {
        "schemaVersion": "digicat-video-features-1.0",
        "source": {"fileName": path.name, "width": width, "height": height, "fps": source_fps, "frameCount": frame_count},
        "sampling": {"sampleFps": sample_fps, "maxWidth": max_width, "sampleCount": len(records)},
        "records": records,
        "limitations": [
            "Frame difference includes camera movement, lighting changes and all moving objects.",
            "It is not a cat detector, pose estimator, action classifier or emotion detector.",
            "Unmeasured sensory channels and internal needs remain null; do not replace null with invented values.",
            "No video frames are uploaded or sent over the network by this script.",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", help="Path to a local video file")
    parser.add_argument("--output", default="digicat-video-features.json")
    parser.add_argument("--sample-fps", type=float, default=2.0)
    parser.add_argument("--max-width", type=int, default=640)
    args = parser.parse_args()
    result = analyze_video(args.video, args.sample_fps, args.max_width)
    output = Path(args.output)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(result['records'])} visual samples to {output}")
    print("Only scene-level visual motion was measured; other sensory/internal-state fields remain unknown.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
