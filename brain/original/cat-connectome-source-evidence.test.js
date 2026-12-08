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

test("audit rejects losing the successful supplementary PDF inspection status", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.contentRetrievedAndInspected = false;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "supplement_content_inspection_missing"));
});

test("audit detects a changed supplementary PDF URL or reported size", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.url = "https://example.invalid/fake.pdf";
  altered.supplementaryAsset.reportedSizeBytes = 1;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.ok(audit.errors.some(item => item.code === "supplementary_asset_metadata_mismatch"));
});


test("source registry distinguishes documented SOAP from successfully tested REST retrieval", () => {
  const routes = CAT_CONNECTOME_SOURCE_EVIDENCE.supplementaryAsset.accessRoutes;
  const audit = auditCatConnectomeSourceEvidence();
  assert.equal(audit.valid, true, JSON.stringify(audit.errors));
  assert.equal(routes[0].transport, "SOAP");
  assert.equal(routes[0].liveRetrievalTested, false);
  assert.equal(routes[1].method, "supplementaryFiles");
  assert.equal(routes[1].transport, "REST GET");
  assert.equal(routes[1].requestId, "PMC7026623");
  assert.equal(routes[1].response, "ZIP archive");
  assert.equal(routes[1].documentationStatus, "official_rest_endpoint");
  assert.equal(routes[1].liveRetrievalTested, true);
  assert.equal(audit.summary.supplementaryPdfInspected, true);
});

test("audit rejects tampered retrieval hashes or false REST success status", () => {
  const altered = structuredClone(CAT_CONNECTOME_SOURCE_EVIDENCE);
  altered.supplementaryAsset.retrievalEvidence.pdfSha256 = "bad";
  altered.supplementaryAsset.accessRoutes[1].liveRetrievalTested = false;
  const audit = auditCatConnectomeSourceEvidence(altered);
  assert.ok(audit.errors.some(item => item.code === "supplement_retrieval_evidence_mismatch"));
  assert.ok(audit.errors.some(item => item.code === "supplementary_access_route_mismatch"));
});
