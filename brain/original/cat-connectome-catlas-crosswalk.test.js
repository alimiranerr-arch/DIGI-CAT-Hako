import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditCatConnectomeCatlasCrosswalk } from "./cat-connectome-catlas-crosswalk.js";

const validRow = {
  sourceRegionNumber: 1,
  catlasVoxelValue: 10,
  label: "17",
  hemisphere: "L",
  lobarParcellation: "occipital",
};

test("Etap63 accepts an explicit exact CATLAS label and hemisphere mapping", () => {
  const report = auditCatConnectomeCatlasCrosswalk([validRow], { expectedRows: 1 });
  assert.equal(report.valid, true);
  assert.equal(report.summary.sourceTableImported, true);
});

test("Etap63 rejects a CATLAS label mismatch", () => {
  const report = auditCatConnectomeCatlasCrosswalk([{ ...validRow, label: "18" }]);
  assert.ok(report.errors.some((issue) => issue.code === "catlas_label_mismatch"));
});

test("Etap63 rejects a hemisphere mismatch", () => {
  const report = auditCatConnectomeCatlasCrosswalk([{ ...validRow, hemisphere: "R" }]);
  assert.ok(report.errors.some((issue) => issue.code === "catlas_hemisphere_mismatch"));
});

test("Etap63 rejects duplicate source region numbers", () => {
  const report = auditCatConnectomeCatlasCrosswalk([
    validRow,
    { ...validRow, catlasVoxelValue: 11, hemisphere: "R" },
  ]);
  assert.ok(report.errors.some((issue) => issue.code === "duplicate_source_region_number"));
});

test("Etap63 rejects duplicate CATLAS voxel values", () => {
  const report = auditCatConnectomeCatlasCrosswalk([
    validRow,
    { ...validRow, sourceRegionNumber: 2 },
  ]);
  assert.ok(report.errors.some((issue) => issue.code === "duplicate_catlas_voxel_value"));
});

test("Etap63 rejects unknown CATLAS voxel values", () => {
  const report = auditCatConnectomeCatlasCrosswalk([{ ...validRow, catlasVoxelValue: 999 }]);
  assert.ok(report.errors.some((issue) => issue.code === "unknown_catlas_voxel_value"));
});

test("Etap63 keeps row-count expectations optional", () => {
  assert.equal(auditCatConnectomeCatlasCrosswalk([validRow]).valid, true);
  const mismatch = auditCatConnectomeCatlasCrosswalk([validRow], { expectedRows: 151 });
  assert.ok(mismatch.errors.some((issue) => issue.code === "row_count_mismatch"));
});

test("Etap63 does not claim import when no crosswalk is supplied", () => {
  const report = auditCatConnectomeCatlasCrosswalk([]);
  assert.equal(report.valid, true);
  assert.equal(report.summary.sourceTableImported, false);
  assert.ok(report.warnings.some((issue) => issue.code === "no_source_crosswalk_supplied"));
});

test("Etap63 requires source lobar parcellation", () => {
  const report = auditCatConnectomeCatlasCrosswalk([{ ...validRow, lobarParcellation: "" }]);
  assert.ok(report.errors.some((issue) => issue.code === "missing_lobar_parcellation"));
});


test("Etap63 audits all 151 rows in the committed Johnson S1 to CATLAS crosswalk", () => {
  const csv = readFileSync(new URL("../../datasets/johnson-2020-s1-catlas-crosswalk.csv", import.meta.url), "utf8").trim();
  const [headerLine, ...dataLines] = csv.split(/\\r?\\n/);
  const headers = headerLine.split(",");
  const rows = dataLines.map((line) => {
    const values = line.split(",");
    const record = Object.fromEntries(headers.map((header, index) => [header, values[index]]));
    return {
      sourceRegionNumber: Number(record.source_region_number),
      catlasVoxelValue: Number(record.catlas_voxel_value),
      label: record.catlas_label,
      hemisphere: record.catlas_hemisphere,
      lobarParcellation: record.source_lobe_parcellation,
    };
  });
  const report = auditCatConnectomeCatlasCrosswalk(rows, { expectedRows: 151 });
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.equal(report.summary.suppliedRows, 151);
  assert.equal(report.summary.uniqueSourceRegionNumbers, 151);
  assert.equal(report.summary.uniqueCatlasVoxelValues, 151);
  assert.equal(report.summary.sourceTableImported, true);
  assert.equal(report.biologicalValidation, "not_performed");
});
