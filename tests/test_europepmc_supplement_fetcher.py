import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "fetch_europepmc_supplement.py"
SPEC = importlib.util.spec_from_file_location("fetch_europepmc_supplement", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class EuropePmcSupplementFetcherTests(unittest.TestCase):
    def test_target_is_the_verified_article_pmcid(self):
        self.assertEqual(MODULE.PMCID, "PMC7026623")
        self.assertEqual(
            MODULE.URL,
            "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7026623/supplementaryFiles",
        )

    def test_download_size_limits_are_bounded(self):
        self.assertEqual(MODULE.MAX_BYTES, 20 * 1024 * 1024)

    def test_status_writer_emits_machine_readable_json(self):
        original = MODULE.OUT
        try:
            with tempfile.TemporaryDirectory() as directory:
                MODULE.OUT = Path(directory)
                MODULE.write_status(pmcid=MODULE.PMCID, retrieved=False, error="test")
                payload = json.loads((Path(directory) / "retrieval-status.json").read_text(encoding="utf-8"))
                self.assertEqual(payload["pmcid"], "PMC7026623")
                self.assertFalse(payload["retrieved"])
                self.assertEqual(payload["error"], "test")
        finally:
            MODULE.OUT = original


if __name__ == "__main__":
    unittest.main()
