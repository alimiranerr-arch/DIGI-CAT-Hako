#!/usr/bin/env python3
"""Build and audit an exact identifier crosswalk from Johnson S1 to CATLAS."""
from __future__ import annotations
import argparse
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_CSV = ROOT / "datasets/johnson-2020-supplementary-table-s1.csv"
ATLAS_JS = ROOT / "brain/original/catlas-label-atlas.js"
OUTPUT_CSV = ROOT / "datasets/johnson-2020-s1-catlas-crosswalk.csv"
OUTPUT_JSON = ROOT / "datasets/johnson-2020-s1-catlas-crosswalk.metadata.json"


def load_atlas(path=ATLAS_JS):
    text = Path(path).read_text(encoding="utf-8")
    marker = "const LABEL_ROWS = "
    start = text.index(marker) + len(marker)
    end = text.index("\\n];", start) + 2
    rows = json.loads(text[start:end])
    keys = [f"{r['label']}{r['hemisphere']}" for r in rows]
    if len(keys) != len(set(keys)):
        raise ValueError("CATLAS concatenated label/hemisphere keys are not unique")
    return rows


def build_crosswalk(source_rows, atlas_rows):
    atlas_by_key = {f"{r['label']}{r['hemisphere']}": r for r in atlas_rows}
    seen_source, seen_voxels = set(), set()
    output = []
    for row in source_rows:
        label = str(row.get("label", "")).strip()
        number = int(row["region_number"])
        if number in seen_source:
            raise ValueError(f"duplicate S1 region number: {number}")
        seen_source.add(number)
        atlas = atlas_by_key.get(label)
        if atlas is None:
            raise ValueError(f"no exact CATLAS label+hemisphere match for S1 label {label!r}")
        voxel = int(atlas["voxelValue"])
        if voxel in seen_voxels:
            raise ValueError(f"duplicate CATLAS voxel value: {voxel}")
        seen_voxels.add(voxel)
        output.append({
            "source_region_number": number,
            "source_label": label,
            "source_lobe_parcellation": row["lobe_parcellation"],
            "catlas_voxel_value": voxel,
            "catlas_label": atlas["label"],
            "catlas_hemisphere": atlas["hemisphere"],
            "catlas_group": atlas["group"],
            "match_basis": "exact_label_plus_hemisphere_suffix",
        })
    if len(output) != len(source_rows):
        raise ValueError("not every S1 row was mapped exactly once")
    extras = [
        {"voxelValue": int(r["voxelValue"]), "label": r["label"], "hemisphere": r["hemisphere"]}
        for r in atlas_rows
        if f"{r['label']}{r['hemisphere']}" not in {str(x.get("label", "")).strip() for x in source_rows}
    ]
    return output, extras


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=SOURCE_CSV)
    parser.add_argument("--atlas", type=Path, default=ATLAS_JS)
    parser.add_argument("--output", type=Path, default=OUTPUT_CSV)
    parser.add_argument("--metadata", type=Path, default=OUTPUT_JSON)
    args = parser.parse_args()
    with args.source.open(newline="", encoding="utf-8") as handle:
        source = list(csv.DictReader(handle))
    atlas = load_atlas(args.atlas)
    crosswalk, extras = build_crosswalk(source, atlas)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(crosswalk[0]))
        writer.writeheader()
        writer.writerows(crosswalk)
    metadata = {
        "schema": "digicat-johnson-s1-catlas-crosswalk-1.0",
        "sourceDataset": str(args.source.relative_to(ROOT)) if args.source.is_relative_to(ROOT) else args.source.name,
        "atlasSource": str(args.atlas.relative_to(ROOT)) if args.atlas.is_relative_to(ROOT) else args.atlas.name,
        "sourceRows": len(source),
        "atlasLabelRows": len(atlas),
        "exactMatchedRows": len(crosswalk),
        "unmatchedSourceRows": 0,
        "atlasLabelsNotInS1": extras,
        "matchingRule": "Exact concatenation of CATLAS label + hemisphere against the S1 region label; no fuzzy matching or biological inference.",
        "interpretationLimits": [
            "Identifier crosswalk only; does not validate anatomical boundaries or connectivity.",
            "S1 lobe-parcellation labels and CATLAS atlas groups remain separate classifications.",
            "CATLAS labels absent from S1 remain unmapped."
        ],
        "biologicalValidation": "not_performed"
    }
    args.metadata.write_text(json.dumps(metadata, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8")
    print(json.dumps({"sourceRows":len(source),"atlasRows":len(atlas),"matched":len(crosswalk),"atlasOnly":len(extras)}, indent=2))


if __name__ == "__main__":
    main()
