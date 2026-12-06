#!/usr/bin/env python3
"""Derive per-cat temporal motion features from DIGI-CAT normalized pose JSON."""
from __future__ import annotations
import argparse, json, math
from collections import defaultdict
from pathlib import Path

def _center(record):
    points=record.get("keypoints",{}); usable=[]
    for name in ("neck","left_shoulder","right_shoulder","left_hip","right_hip"):
        p=points.get(name)
        if p and isinstance(p.get("x"),(int,float)) and isinstance(p.get("y"),(int,float)): usable.append((float(p["x"]),float(p["y"])))
    if not usable: usable=[(float(p["x"]),float(p["y"])) for p in points.values() if p and isinstance(p.get("x"),(int,float)) and isinstance(p.get("y"),(int,float))]
    return (sum(p[0] for p in usable)/len(usable),sum(p[1] for p in usable)/len(usable)) if usable else None

def analyze_sequences(payload,fps=None,max_gap_seconds=2.0):
    groups=defaultdict(list); records=payload.get("records",[])
    for index,record in enumerate(records):
        subject=str(record.get("subject_id","unknown")); timestamp=record.get("timestamp_seconds")
        if timestamp is None:
            frame=record.get("frame_index")
            if frame is not None and fps and fps>0: timestamp=float(frame)/fps
            elif len(records)==1: timestamp=0.0
            else: raise ValueError("Each multi-frame record needs timestamp_seconds, or frame_index plus --fps")
        timestamp=float(timestamp)
        if not math.isfinite(timestamp): raise ValueError("timestamps must be finite")
        groups[subject].append((timestamp,index,record))
    output=[]
    for subject,items in sorted(groups.items()):
        items.sort(key=lambda x:(x[0],x[1])); previous=None
        for timestamp,index,record in items:
            center=_center(record); dt=dx=dy=speed=acceleration=None; direction="unknown"; valid=False
            if previous is not None and center is not None and previous[1] is not None:
                gap=timestamp-previous[0]
                if 0<gap<=max_gap_seconds:
                    dx=center[0]-previous[1][0]; dy=center[1]-previous[1][1]; speed=math.hypot(dx,dy)/gap
                    direction="right" if abs(dx)>=abs(dy) and dx>0 else "left" if abs(dx)>=abs(dy) else "down" if dy>0 else "up"
                    if previous[2] is not None: acceleration=(speed-previous[2])/gap
                    dt=gap; valid=True
            output.append({"record_id":record.get("record_id","unknown"),"subject_id":subject,"timestamp_seconds":timestamp,
              "center":{"x":round(center[0],6),"y":round(center[1],6)} if center else None,
              "motion":{"valid":valid,"delta_seconds":round(dt,6) if dt is not None else None,"dx_per_frame":round(dx,6) if dx is not None else None,
                "dy_per_frame":round(dy,6) if dy is not None else None,"normalized_speed_per_second":round(speed,6) if speed is not None else None,
                "normalized_acceleration_per_second2":round(acceleration,6) if acceleration is not None else None,"direction":direction}})
            previous=(timestamp,center,speed if valid else None)
    return {"schema":"digicat-temporal-pose-features-1.0","source_schema":payload.get("schema"),"subject_count":len(groups),"record_count":len(output),"records":output,
      "limitations":["Motion is estimated from 2D image coordinates and can be affected by camera movement and perspective.","Each subject_id is analyzed independently; incorrect tracking IDs produce incorrect trajectories.","Gaps, duplicate timestamps, and missing centers do not produce velocity estimates.","These measurements do not identify behavior, emotion, intent, or neural activity."]}

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("input",type=Path); p.add_argument("--output",type=Path,default=Path("digicat-temporal-pose.json"))
    p.add_argument("--fps",type=float,default=None); p.add_argument("--max-gap-seconds",type=float,default=2.0); a=p.parse_args()
    if a.fps is not None and (not math.isfinite(a.fps) or a.fps<=0): p.error("--fps must be positive")
    if not math.isfinite(a.max_gap_seconds) or a.max_gap_seconds<=0: p.error("--max-gap-seconds must be positive")
    payload=json.loads(a.input.read_text(encoding="utf-8")); result=analyze_sequences(payload,a.fps,a.max_gap_seconds)
    a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Analyzed {result['record_count']} pose records across {result['subject_count']} subjects -> {a.output}")
if __name__=="__main__": main()
