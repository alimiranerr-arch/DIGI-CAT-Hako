import test from "node:test";
import assert from "node:assert/strict";
import {
  CAT_CONNECTOME_SOURCE_EVIDENCE,
  auditCatConnectomeSourceEvidence,
} from "./cat-connectome-source-evidence.js";

test("published connectome source evidence passes without claiming matrix import", () => {
  const audit = auditCatConnectomeSourceEvidence();
  assert.equal(audit.valid, true, JSON.stringify(audit.errors));
  assert.equal(audit.summary.nodeCount, 151);
  assert.equal(audit.summary.streamlineCount, 2000000);
  assert.equal(audit.summary.cornellFileCount, 4);
  assert.equal(audit.summary.matrixImported, false);
  assert.equal(audit.summary.supplementaryTableIsAdjacencyMatrix, false);
  assert.equal(audit.biologicalValidation, "not_performed");
  assert.ok(audit.warnings.some(item => item.code === "matrix_not_imported"));
});

test("audit rejects a fabricated claim that the matrix was imported", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.matrix.importedIntoProject = true;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "unsupported_matrix_import_claim"));
});

test("audit keeps node-level supplementary metrics distinct from pairwise edges", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryTable.representsPairwiseAdjacencyMatrix = true;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.ok(audit.errors.some(item => item.code === "supplementary_table_misclassified"));
});

test("audit detects incorrect node count and tractography method metadata", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.matrix.nodeCount = 150;
  altered.matrix.streamlineWeighting = "unweighted";
  const audit = auditCatConnectomeSourceEvidence(altered);
  const codes = audit.errors.map(item => item.code);
  assert.ok(codes.includes("matrix_node_metadata_mismatch"));
  assert.ok(codes.includes("matrix_method_metadata_mismatch"));
});

test("audit detects an incomplete source file inventory", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.cornellFiles.pop();
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.ok(audit.errors.some(item => item.code === "cornell_file_inventory_mismatch"));
});

test("audit rejects unsupported schemas and missing provenance", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.schema = "wrong";
  altered.source.doi = "";
  const audit = auditCatConnectomeSourceEvidence(altered);
  const codes = audit.errors.map(item => item.code);
  assert.ok(codes.includes("unsupported_schema"));
  assert.ok(codes.includes("missing_source_provenance"));
});

test("source evidence remains unchanged after audit", () => {
  const before = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  auditCatConnectomeSourceEvidence(CAT_CONNECTOME_SOURCE_EVIDENCE);
  assert.deepEqual(CAT_CONNECTOME_SOURCE_EVIDENCE, before);
});


test("source registry records the linked supplementary PDF without claiming retrieval", () => {
  const audit = auditCatConnectomeSourceEvidence();
  assert.equal(audit.valid, true, JSON.stringify(audit.errors));
  assert.equal(audit.summary.supplementaryPdfLinked, true);
  assert.equal(audit.summary.supplementaryPdfInspected, false);
});

test("audit rejects an unsupported claim that the supplementary PDF was inspected", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.contentRetrievedAndInspected = true;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "unsupported_supplement_content_inspection_claim"));
});

test("audit detects a changed supplementary PDF URL or reported size", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.url = "https://example.invalid/fake.pdf";
  altered.supplementaryAsset.reportedSizeBytes = 1;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.ok(audit.errors.some(item => item.code === "supplementary_asset_metadata_mismatch"));
});


test("source registry records the documented Europe PMC SOAP route without claiming retrieval", () => {
  const route = CAT_CONNECTOME_SOURCE_EVIDENCE.supplementaryAsset.accessRoutes[0];
  const audit = auditCatConnectomeSourceEvidence();
  assert.equal(audit.valid, true, JSON.stringify(audit.errors));
  assert.equal(route.provider, "Europe PMC");
  assert.equal(route.method, "getSupplementaryFiles");
  assert.equal(route.transport, "SOAP");
  assert.equal(route.requestId, "PMC7026623");
  assert.equal(route.response, "ZIP attachment");
  assert.equal(route.documentationStatus, "officially_documented");
  assert.equal(route.liveRetrievalTested, false);
  assert.equal(audit.summary.supplementaryPdfInspected, false);
});

test("audit rejects a false claim that the supplementary API route was live-tested", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.accessRoutes[0].liveRetrievalTested = true;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "supplementary_access_route_mismatch"));
});
