#!/usr/bin/env python3
"""Convert CRCD-style 18-point cat pose annotations into DIGI-CAT pose features."""
from __future__ import annotations
import argparse, csv, json, math
from pathlib import Path
from typing import Any

KEYPOINTS = (
    "left_back_paw", "left_elbow", "left_eye", "left_front_paw",
    "left_hip", "left_knee", "left_shoulder", "neck", "nose",
    "right_back_paw", "right_elbow", "right_eye", "right_front_paw",
    "right_hip", "right_knee", "right_shoulder", "root_of_tail", "tip_of_tail",
)
PAIRS = (("left_eye","right_eye"),("left_shoulder","right_shoulder"),("left_hip","right_hip"),("left_front_paw","right_front_paw"),("left_back_paw","right_back_paw"))
SEGMENTS = (("nose","neck"),("neck","left_shoulder"),("neck","right_shoulder"),("left_shoulder","left_elbow"),("left_elbow","left_front_paw"),("right_shoulder","right_elbow"),("right_elbow","right_front_paw"),("neck","left_hip"),("neck","right_hip"),("left_hip","left_knee"),("left_knee","left_back_paw"),("right_hip","right_knee"),("right_knee","right_back_paw"),("root_of_tail","tip_of_tail"))

def valid_point(value: Any):
    if value is None: return None
    if isinstance(value, dict):
        x,y=value.get("x"),value.get("y"); c=value.get("confidence",value.get("visibility",1))
    elif isinstance(value,(list,tuple)) and len(value)>=2:
        x,y=value[0],value[1]; c=value[2] if len(value)>2 else 1
    else: return None
    try: x,y,c=float(x),float(y),float(c)
    except (TypeError,ValueError): return None
    if not all(math.isfinite(v) for v in (x,y,c)) or c<=0: return None
    return x,y,max(0,min(1,c))

def xy(p):
    return {"x":round(p[0],6),"y":round(p[1],6)} if p else None

def vec(a,b):
    return {"dx":round(b[0]-a[0],6),"dy":round(b[1]-a[1],6)} if a and b else None

def normalize_pose(record):
    width=float(record.get("image_width",record.get("width",0)))
    height=float(record.get("image_height",record.get("height",0)))
    if not math.isfinite(width) or not math.isfinite(height) or width<=0 or height<=0:
        raise ValueError("Each pose record needs positive image_width and image_height")
    record_id=str(record.get("record_id",record.get("image_id",""))).strip()
    subject_id=str(record.get("subject_id",record.get("cat_id",""))).strip()
    if not record_id or not subject_id:
        raise ValueError("Each pose record needs a non-empty record_id/image_id and subject_id/cat_id")
    raw=record.get("keypoints",{})
    if isinstance(raw,list):
        names=record.get("keypoint_names",list(KEYPOINTS))
        raw={name:raw[i] for i,name in enumerate(names) if i<len(raw)}
    if not isinstance(raw,dict): raise ValueError("keypoints must be an object or named list")
    points={}
    for name in KEYPOINTS:
        p=valid_point(raw.get(name))
        if p is None: points[name]=None; continue
        x,y,c=p
        points[name]={"x":round(x/width,6),"y":round(y/height,6),"confidence":round(c,4)} if 0<=x<=width and 0<=y<=height else None
    def midpoint(a,b):
        p,q=points[a],points[b]
        return ((p["x"]+q["x"])/2,(p["y"]+q["y"])/2) if p and q else None
    eye=midpoint("left_eye","right_eye"); shoulder=midpoint("left_shoulder","right_shoulder"); hip=midpoint("left_hip","right_hip")
    lengths=[]
    for a,b in SEGMENTS:
        if points[a] and points[b]:
            lengths.append(math.hypot(points[a]["x"]-points[b]["x"],points[a]["y"]-points[b]["y"]))
    asym=[]
    for a,b in PAIRS:
        if points[a] and points[b]:
            asym.append(math.hypot(points[a]["x"]-points[b]["x"],points[a]["y"]-points[b]["y"]))
    visible=[p for p in points.values() if p]
    tail_a=points["root_of_tail"]; tail_b=points["tip_of_tail"]
    features={
      "visible_keypoint_count":len(visible),
      "keypoint_visibility_ratio":round(len(visible)/18,4),
      "eye_center":xy(eye),"shoulder_center":xy(shoulder),"hip_center":xy(hip),
      "head_to_body_vector":vec(shoulder,eye),"body_axis_vector":vec(hip,shoulder),
      "tail_vector":vec((tail_a["x"],tail_a["y"]) if tail_a else None,(tail_b["x"],tail_b["y"]) if tail_b else None),
      "mean_visible_confidence":round(sum(p["confidence"] for p in visible)/len(visible),4) if visible else None,
      "visible_segment_count":len(lengths),
      "mean_visible_segment_length_normalized":round(sum(lengths)/len(lengths),6) if lengths else None,
      "left_right_asymmetry":round(sum(asym)/len(asym),6) if asym else None
    }
    return {"record_id":record_id,"subject_id":subject_id,"frame_index":record.get("frame_index"),"timestamp_seconds":record.get("timestamp_seconds",record.get("timestamp")),"image_width":int(width),"image_height":int(height),"coordinate_system":"image-normalized-0-to-1","keypoint_names":list(KEYPOINTS),"keypoints":points,"features":features,"provenance":record.get("provenance",{}),"limitations":["2D image coordinates only; not 3D joint positions.","Occluded or unannotated points remain null; they are not guessed.","Pose geometry does not measure emotion, intention, or neural activity.","A single frame does not establish motion; temporal features require ordered frames for the same tracked subject."]}

def load_records(path):
    if path.suffix.lower()==".json":
        data=json.loads(path.read_text(encoding="utf-8")); records=data.get("records") if isinstance(data,dict) else data
        if not isinstance(records,list): raise ValueError("JSON must be a list or contain a records list")
        return records
    if path.suffix.lower()==".csv":
        with path.open(newline="",encoding="utf-8-sig") as f: rows=list(csv.DictReader(f))
        records=[]
        for row in rows:
            r={"record_id":row.get("record_id",row.get("image_id")),"subject_id":row.get("subject_id",row.get("cat_id")),"image_width":row.get("image_width",row.get("width")),"image_height":row.get("image_height",row.get("height")),"keypoints":{},"provenance":{"source_file":path.name}}
            for name in KEYPOINTS:
                x,y=row.get(name+"_x"),row.get(name+"_y")
                if x not in (None,"") and y not in (None,""): r["keypoints"][name]=[x,y,row.get(name+"_confidence") or 1]
            records.append(r)
        return records
    raise ValueError("Input must be .json or normalized .csv")

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("input",type=Path); p.add_argument("--output",type=Path,default=Path("digicat-pose-features.json")); a=p.parse_args()
    records=[normalize_pose(r) for r in load_records(a.input)]
    payload={"schema":"digicat-pose-features-1.0","source_file":a.input.name,"record_count":len(records),"keypoint_count":18,"records":records,"notice":"Use only annotation files you are authorized to process. No dataset download or redistribution is performed."}
    a.output.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Converted {len(records)} pose records -> {a.output}")
if __name__=="__main__": raise SystemExit(main())
