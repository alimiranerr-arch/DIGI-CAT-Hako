#!/usr/bin/env python3
"""Fetch and inspect the Europe PMC supplementary ZIP for PMC7026623.

The script keeps the original archive, extracts only the expected S1 PDF, and
writes a small manifest plus extracted text for reproducibility. It never
constructs or estimates connectome values.
"""
from __future__ import annotations

import hashlib
import json
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

PMCID = "PMC7026623"
URL = f"https://www.ebi.ac.uk/europepmc/webservices/rest/{PMCID}/supplementaryFiles"
OUT = Path("connectome-supplement-output")
MAX_BYTES = 20 * 1024 * 1024


def write_status(**fields: object) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "retrieval-status.json").write_text(
        json.dumps(fields, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(
        URL,
        headers={\n            "User-Agent": "DIGI-CAT-Hako research-data retrieval/1.0",\n            "Accept": "application/zip",\n        },
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = response.read(MAX_BYTES + 1)
            status = response.status
            content_type = response.headers.get("Content-Type", "")
    except urllib.error.HTTPError as exc:
        write_status(
            pmcid=PMCID, url=URL, retrieved=False, httpStatus=exc.code,
            error="HTTP error from Europe PMC; no source file was imported."
        )
        print(f"Europe PMC returned HTTP {exc.code}", file=sys.stderr)
        return 2
    except Exception as exc:  # network/TLS/timeout errors are recorded, not hidden
        write_status(
            pmcid=PMCID, url=URL, retrieved=False,
            errorType=type(exc).__name__, error=str(exc)[:500],
        )
        print(f"Europe PMC retrieval failed: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 3

    if len(payload) > MAX_BYTES:
        write_status(pmcid=PMCID, url=URL, retrieved=False, error="Response exceeded 20 MiB safety limit.")
        return 4
    archive_path = OUT / f"{PMCID}-supplementary.zip"
    archive_path.write_bytes(payload)
    if not zipfile.is_zipfile(archive_path):
        write_status(
            pmcid=PMCID, url=URL, retrieved=False, httpStatus=status,
            contentType=content_type, responseBytes=len(payload),
            error="Response was not a ZIP archive; raw response retained for diagnosis.",
        )
        return 5

    with zipfile.ZipFile(archive_path) as archive:
        members = [item for item in archive.infolist() if not item.is_dir()]
        names = [item.filename for item in members]
        candidates = [item for item in members if Path(item.filename).name.lower() == "table_1.pdf"]
        if len(candidates) != 1:
            write_status(
                pmcid=PMCID, url=URL, retrieved=True, archiveSha256=hashlib.sha256(payload).hexdigest(),
                archiveBytes=len(payload), members=names,
                expectedPdfMatches=len(candidates),
                error="Expected exactly one Table_1.pdf; no PDF extracted.",
            )
            return 6
        item = candidates[0]
        if item.file_size > 5 * 1024 * 1024:
            write_status(pmcid=PMCID, url=URL, retrieved=True, members=names, error="PDF exceeded 5 MiB limit.")
            return 7
        pdf_bytes = archive.read(item)
        if not pdf_bytes.startswith(b"%PDF-"):
            write_status(pmcid=PMCID, url=URL, retrieved=True, members=names, error="Candidate did not have a PDF signature.")
            return 8
        pdf_path = OUT / "Table_1.pdf"
        pdf_path.write_bytes(pdf_bytes)

    manifest = {
        "pmcid": PMCID,
        "url": URL,
        "retrieved": True,
        "httpStatus": status,
        "contentType": content_type,
        "archiveBytes": len(payload),
        "archiveSha256": hashlib.sha256(payload).hexdigest(),
        "members": names,
        "selectedPdf": item.filename,
        "pdfBytes": len(pdf_bytes),
        "pdfSha256": hashlib.sha256(pdf_bytes).hexdigest(),
        "pdfHeaderValid": True,
        "contentInspected": False,
        "warning": "PDF bytes retrieved; text extraction is performed in the workflow step.",
    }
    write_status(**manifest)
    print(json.dumps(manifest, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
