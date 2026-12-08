import test from "node:test";
import assert from "node:assert/strict";
import {
  CAT_REGION_ENDPOINT_EVIDENCE,
  CAT_REGION_ENDPOINT_EVIDENCE_SOURCE,
  auditCatRegionEndpointEvidence,
  getRegionEndpointEvidenceForTract
} from "./cat-region-endpoint-evidence.js";

test("all endpoint descriptions pass source and schema audit", () => {
  const report = auditCatRegionEndpointEvidence();
  assert.equal(report.valid, true, report.errors.join("; "));
  assert.equal(report.checkedRecords, 12);
  assert.equal(report.sourceConnectomeNodeCount, 151);
});

test("fornix endpoints match the source description", () => {
  const record = getRegionEndpointEvidenceForTract("fornix")[0];
  assert.deepEqual(record.endpointRegions, ["mammillary_bodies", "hippocampus"]);
});

test("corticospinal tract is described between frontoparietal cortex and spinal cord", () => {
  const record = getRegionEndpointEvidenceForTract("corticospinal_tract")[0];
  assert.deepEqual(record.endpointRegions, ["frontoparietal_cortex", "spinal_cord"]);
});

test("cerebellar tract family can have separately named source descriptions", () => {
  assert.equal(getRegionEndpointEvidenceForTract("cerebellar_tracts").length, 4);
});

test("unknown tract lookup returns no records", () => {
  assert.deepEqual(getRegionEndpointEvidenceForTract("not_a_tract"), []);
});

test("duplicate records and missing endpoints are rejected", () => {
  const duplicate = [...CAT_REGION_ENDPOINT_EVIDENCE, CAT_REGION_ENDPOINT_EVIDENCE[0]];
  assert.equal(auditCatRegionEndpointEvidence(duplicate).valid, false);
  const missing = CAT_REGION_ENDPOINT_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, endpointRegions: [] } : record
  );
  assert.equal(auditCatRegionEndpointEvidence(missing).valid, false);
});

test("direction, weights and synapse counts cannot be added as if measured", () => {
  const mutated = CAT_REGION_ENDPOINT_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, directionality: "directed", connectionStrength: 0.8 } : record
  );
  const report = auditCatRegionEndpointEvidence(mutated, CAT_REGION_ENDPOINT_EVIDENCE_SOURCE);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some((error) => error.includes("direction, connection strength")));
});

test("unknown source IDs are rejected", () => {
  const mutated = CAT_REGION_ENDPOINT_EVIDENCE.map((record, index) =>
    index === 0 ? { ...record, sourceIds: ["invented_source"] } : record
  );
  assert.equal(auditCatRegionEndpointEvidence(mutated).valid, false);
});
