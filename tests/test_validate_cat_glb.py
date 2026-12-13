import json
import struct
import tempfile
import unittest
from pathlib import Path

from tools.validate_cat_glb import GlbValidationError, inspect_document, inspect_file


def make_glb(document):
    payload = json.dumps(document, separators=(",", ":")).encode("utf-8")
    payload += b" " * ((4 - len(payload) % 4) % 4)
    chunk = struct.pack("<II", len(payload), 0x4E4F534A) + payload
    total = 12 + len(chunk)
    return struct.pack("<4sII", b"glTF", 2, total) + chunk


class ValidateCatGlbTests(unittest.TestCase):
    def test_skinned_mesh_with_valid_joints_passes(self):
        document = {
            "asset": {"version": "2.0"},
            "nodes": [{"mesh": 0, "skin": 0}, {"name": "Root"}, {"name": "Spine"}],
            "meshes": [{"primitives": [{}]}],
            "skins": [{"joints": [1, 2]}],
            "animations": [{"name": "Walk"}],
        }
        report = inspect_document(document)
        self.assertTrue(report["rig_usable"])
        self.assertEqual(report["skinned_mesh_node_count"], 1)
        self.assertEqual(report["animation_count"], 1)

    def test_static_mesh_is_rejected_as_rig_candidate(self):
        report = inspect_document({
            "nodes": [{"mesh": 0}],
            "meshes": [{"primitives": [{}]}],
        })
        self.assertFalse(report["rig_usable"])
        self.assertTrue(any("No skinned mesh" in warning for warning in report["warnings"]))

    def test_invalid_joint_index_is_rejected(self):
        report = inspect_document({
            "nodes": [{"mesh": 0, "skin": 0}],
            "meshes": [{"primitives": [{}]}],
            "skins": [{"joints": [4, 9]}],
        })
        self.assertFalse(report["rig_usable"])
        self.assertTrue(any("invalid node indices" in warning for warning in report["warnings"]))

    def test_file_container_is_read(self):
        document = {
            "nodes": [{"mesh": 0, "skin": 0}, {"name": "Root"}, {"name": "Joint"}],
            "meshes": [{"primitives": [{}]}],
            "skins": [{"joints": [1, 2]}],
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "candidate.glb"
            path.write_bytes(make_glb(document))
            self.assertTrue(inspect_file(path)["rig_usable"])

    def test_invalid_header_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.glb"
            path.write_bytes(b"not-a-glb")
            with self.assertRaises(GlbValidationError):
                inspect_file(path)


if __name__ == "__main__":
    unittest.main()
