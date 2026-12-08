import test from "node:test";
import assert from "node:assert/strict";
import {
  CAT_CONNECTIVITY_EVIDENCE_SOURCES,
  CAT_REGION_CONNECTIVITY_EVIDENCE,
  auditCatRegionConnectivityEvidence,
  getConnectivityEvidenceForTract
} from "./cat-region-connectivity-evidence.js";

test("all feline DTI atlas tracts are registered", () => {
  const report = auditCatRegionConnectivityEvidence();
  assert.equal(report.valid, true, report.errors.join("; "));
  assert.equal(report.checkedRecords, report.checkedAtlasTracts);
  assert.equal(report.registeredTracts, report.checkedAtlasTracts);
  assert.equal(report.directedRegionalEdges, 0);
});

test("tract lookup returns matching evidence", () => {
  assert.equal(getConnectivityEvidenceForTract("corpus_callosum").length, 1);
  assert.equal(getConnectivityEvidenceForTract("not_a_tract").length, 0);
});

test("unknown tract IDs are rejected", () => {
  const records = [...CAT_REGION_CONNECTIVITY_EVIDENCE, { ...CAT_REGION_CONNECTIVITY_EVIDENCE[0], id: "unknown", tractId: "unknown_tract" }];
  assert.equal(auditCatRegionConnectivityEvidence(records).valid, false);
});

test("invented endpoints and directionality are rejected", () => {
  const records = CAT_REGION_CONNECTIVITY_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, fromRegion: "thalamus", toRegion: "visual_cortex", directionality: "directed" } : record
  );
  const report = auditCatRegionConnectivityEvidence(records);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.includes("endpoints must remain null")));
});

test("unsupported quantitative connectivity claims are rejected", () => {
  const records = CAT_REGION_CONNECTIVITY_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, connectionStrength: 0.8 } : record
  );
  assert.equal(auditCatRegionConnectivityEvidence(records).valid, false);
});

test("unknown sources and duplicate tract records are rejected", () => {
  const records = [...CAT_REGION_CONNECTIVITY_EVIDENCE, { ...CAT_REGION_CONNECTIVITY_EVIDENCE[0], id: "duplicate_tract" }];
  const report = auditCatRegionConnectivityEvidence(records, CAT_CONNECTIVITY_EVIDENCE_SOURCES);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.includes("duplicate tract evidence")));
  const badSource = CAT_REGION_CONNECTIVITY_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, sourceIds: ["missing_source"] } : record
  );
  assert.equal(auditCatRegionConnectivityEvidence(badSource).valid, false);
});
