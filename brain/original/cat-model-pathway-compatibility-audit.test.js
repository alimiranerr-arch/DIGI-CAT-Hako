import test from "node:test";
import assert from "node:assert/strict";
import { CAT_NEURAL_PATHWAYS } from "./cat-biophysical-neurons.js";
import { CAT_REGION_CONNECTIVITY_EVIDENCE } from "./cat-region-connectivity-evidence.js";
import { auditModelPathwayEvidenceCompatibility } from "./cat-model-pathway-compatibility-audit.js";

test("current computational pathways are reported as assumptions, not biological edges", () => {
  const report = auditModelPathwayEvidenceCompatibility();
  assert.equal(report.valid, true, report.errors.join("; "));
  assert.equal(report.checkedPathways, CAT_NEURAL_PATHWAYS.length);
  assert.equal(report.compatiblePathways, 0);
  assert.equal(report.modelAssumptions, CAT_NEURAL_PATHWAYS.length);
  assert.equal(report.endpointEvidenceMissing, CAT_NEURAL_PATHWAYS.length);
  assert.equal(report.resolvedEndpointEvidenceRecords, 0);
  assert.equal(report.biologicalValidation, "not_performed");
});

test("all current DTI records remain endpoint-unresolved", () => {
  assert.ok(CAT_REGION_CONNECTIVITY_EVIDENCE.length > 0);
  assert.ok(CAT_REGION_CONNECTIVITY_EVIDENCE.every((record) =>
    record.fromRegion === null && record.toRegion === null
  ));
});

test("duplicate pathway IDs are rejected", () => {
  const pathways = [...CAT_NEURAL_PATHWAYS, { ...CAT_NEURAL_PATHWAYS[0] }];
  const report = auditModelPathwayEvidenceCompatibility(pathways);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.includes("duplicate model pathway id")));
});

test("unknown computational populations are rejected", () => {
  const pathways = CAT_NEURAL_PATHWAYS.map((pathway, index) =>
    index === 0 ? { ...pathway, from: "visual_cortex" } : pathway
  );
  const report = auditModelPathwayEvidenceCompatibility(pathways);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.includes("known computational population")));
});

test("missing inputs are safely rejected", () => {
  assert.equal(auditModelPathwayEvidenceCompatibility(null).valid, false);
  assert.equal(auditModelPathwayEvidenceCompatibility(CAT_NEURAL_PATHWAYS, null).valid, false);
});

test("report does not invent a match from tract labels alone", () => {
  const report = auditModelPathwayEvidenceCompatibility(CAT_NEURAL_PATHWAYS, [
    { id: "tract", label: "Korpus kallozum", fromRegion: null, toRegion: null }
  ]);
  assert.equal(report.compatiblePathways, 0);
  assert.ok(report.results.every((result) => result.matchingDtiEvidenceIds.length === 0));
});
