import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ResearchDataRegistryTests(unittest.TestCase):
    def test_external_registry_has_provenance_and_review_gates(self):
        registry = json.loads((ROOT / "data" / "external-datasets.json").read_text(encoding="utf-8"))
        self.assertEqual(registry["schemaVersion"], "1.0")
        self.assertTrue(registry["policy"]["requireSourceCitation"])
        self.assertTrue(registry["policy"]["requireLicenseReviewBeforeUse"])
        ids = {item["id"] for item in registry["datasets"]}
        self.assertTrue({"crcd", "catcam", "domestic-cat-ethogram"}.issubset(ids))
        for item in registry["datasets"]:
            self.assertTrue(item["title"])
            self.assertTrue(item["url"].startswith("https://"))
            self.assertTrue(item["license"])
            self.assertTrue(item["useStatus"])
            self.assertTrue(item["notes"])

    def test_crcd_is_not_marked_as_unrestricted_or_redistributable(self):
        registry = json.loads((ROOT / "data" / "external-datasets.json").read_text(encoding="utf-8"))
        crcd = next(item for item in registry["datasets"] if item["id"] == "crcd")
        self.assertEqual(crcd["license"], "CC BY-NC-ND 4.0")
        self.assertEqual(crcd["useStatus"], "REVIEW_REQUIRED")
        self.assertTrue(any("redistribute" in note.lower() for note in crcd["notes"]))

    def test_sutlac_profile_does_not_invent_unknown_traits(self):
        profile = json.loads((ROOT / "data" / "cats" / "sutlac.profile.json").read_text(encoding="utf-8"))
        self.assertEqual(profile["displayName"], "Sütlaç")
        self.assertEqual(profile["species"], "Felis catus")
        self.assertIsNone(profile["profileData"]["appearance"])
        self.assertIsNone(profile["profileData"]["age"])
        self.assertEqual(profile["profileData"]["knownBehaviors"], [])
        self.assertEqual(profile["provenance"]["status"], "awaiting-user-provided-observations")


if __name__ == "__main__":
    unittest.main()
