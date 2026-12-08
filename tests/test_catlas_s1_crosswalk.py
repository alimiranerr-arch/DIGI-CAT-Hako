import csv
import importlib.util
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "audit_catlas_s1_crosswalk.py"
SPEC = importlib.util.spec_from_file_location("audit_catlas_s1_crosswalk", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
ROOT = Path(__file__).resolve().parents[1]


class CatlasS1CrosswalkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with (ROOT / "datasets/johnson-2020-supplementary-table-s1.csv").open(newline="", encoding="utf-8") as handle:
            cls.source = list(csv.DictReader(handle))
        cls.atlas = MODULE.load_atlas()

    def test_all_151_s1_rows_have_exact_catlas_matches(self):
        mapped, extras = MODULE.build_crosswalk(self.source, self.atlas)
        self.assertEqual(len(mapped), 151)
        self.assertEqual([r["source_region_number"] for r in mapped], list(range(1, 152)))
        self.assertEqual(len({r["catlas_voxel_value"] for r in mapped}), 151)
        self.assertTrue(all(r["match_basis"] == "exact_label_plus_hemisphere_suffix" for r in mapped))

    def test_four_catlas_labels_are_outside_s1_scope(self):
        _, extras = MODULE.build_crosswalk(self.source, self.atlas)
        self.assertEqual(
            extras,
            [
                {"voxelValue": 132, "label": "ALd", "hemisphere": "L"},
                {"voxelValue": 133, "label": "ALd", "hemisphere": "R"},
                {"voxelValue": 134, "label": "ALv", "hemisphere": "L"},
                {"voxelValue": 135, "label": "ALv", "hemisphere": "R"},
            ],
        )

    def test_no_fuzzy_match_is_attempted(self):
        altered = [dict(row) for row in self.source]
        altered[0]["label"] = "Hipp"
        with self.assertRaisesRegex(ValueError, "no exact CATLAS"):
            MODULE.build_crosswalk(altered, self.atlas)

    def test_duplicate_source_region_number_is_rejected(self):
        altered = [dict(row) for row in self.source]
        altered[1]["region_number"] = altered[0]["region_number"]
        with self.assertRaisesRegex(ValueError, "duplicate S1"):
            MODULE.build_crosswalk(altered, self.atlas)

    def test_duplicate_atlas_key_is_rejected(self):
        altered = list(self.atlas) + [dict(self.atlas[0])]
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "atlas.js"
            import json
            path.write_text("const LABEL_ROWS = " + json.dumps(altered) + "\\n];", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "keys are not unique"):
                MODULE.load_atlas(path)

    def test_source_lobe_and_catlas_group_are_not_collapsed(self):
        mapped, _ = MODULE.build_crosswalk(self.source, self.atlas)
        self.assertEqual(mapped[0]["source_lobe_parcellation"], "Subcortical")
        self.assertEqual(mapped[0]["catlas_group"], "subcortical_or_cerebellar")
        self.assertNotEqual(mapped[0]["source_lobe_parcellation"], mapped[0]["catlas_group"])


if __name__ == "__main__":
    unittest.main()
