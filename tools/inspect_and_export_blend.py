import bpy
import json
import os
import sys

args = sys.argv[sys.argv.index("--") + 1:]
source_path, output_path, report_path = args

bpy.ops.wm.open_mainfile(filepath=source_path)

objects = []
for obj in bpy.data.objects:
    item = {
        "name": obj.name,
        "type": obj.type,
        "parent": obj.parent.name if obj.parent else None,
        "has_animation_data": bool(obj.animation_data),
        "action": obj.animation_data.action.name if obj.animation_data and obj.animation_data.action else None,
        "dimensions": [round(float(v), 5) for v in obj.dimensions],
        "location": [round(float(v), 5) for v in obj.location],
    }
    if obj.type == "ARMATURE":
        item["bones"] = len(obj.data.bones)
        item["bone_names"] = [b.name for b in obj.data.bones]
    if obj.type == "MESH":
        item["vertices"] = len(obj.data.vertices)
        item["polygons"] = len(obj.data.polygons)
        item["materials"] = [m.name if m else None for m in obj.data.materials]
        item["vertex_groups"] = [g.name for g in obj.vertex_groups]
    objects.append(item)

actions = [{
    "name": a.name,
    "frame_range": [float(a.frame_range[0]), float(a.frame_range[1])],
    "fcurves": len(a.fcurves),
} for a in bpy.data.actions]

report = {
    "blender_version": bpy.app.version_string,
    "source_file": os.path.basename(source_path),
    "objects": objects,
    "actions": actions,
    "images": [{"name": i.name, "packed": bool(i.packed_file), "filepath": i.filepath} for i in bpy.data.images],
    "has_armature": any(o["type"] == "ARMATURE" for o in objects),
    "has_actions": bool(actions),
}
os.makedirs(os.path.dirname(output_path), exist_ok=True)
os.makedirs(os.path.dirname(report_path), exist_ok=True)

mesh_count = sum(1 for o in bpy.data.objects if o.type == "MESH")
if mesh_count:
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format="GLB",
        export_animations=True,
        export_apply=True,
        export_yup=True,
    )
    report["exported_glb"] = True
    report["glb_bytes"] = os.path.getsize(output_path)
else:
    report["exported_glb"] = False

with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

print("DIGI-CAT_MODEL_REPORT=" + json.dumps(report, ensure_ascii=False))
