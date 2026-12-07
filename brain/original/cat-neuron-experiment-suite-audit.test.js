import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { auditCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite-audit.js";

test("default experiment suite passes its complete integrity audit", () => {
  const suite = runCatNeuronExperimentSuite();
  const audit = auditCatNeuronExperimentSuite(suite);
  assert.equal(audit.valid, true, JSON.stringify(audit.errors));
  assert.equal(audit.summary.protocolCount, 4);
  assert.equal(audit.summary.comparisonCount, 3);
  assert.equal(audit.summary.sensitivityAuditCount, 4);
  assert.equal(audit.biologicalValidation, "not_performed");
});

test("suite audit detects missing and mismatched protocol results", () => {
  const suite = runCatNeuronExperimentSuite({ includeSensitivity: false });
  delete suite.results.brief_play_drive;
  const missing = auditCatNeuronExperimentSuite(suite);
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.some(error => error.code === "missing_protocol_result"));

  const second = runCatNeuronExperimentSuite({ includeSensitivity: false });
  second.results.brief_play_drive.experiment.protocolId = "baseline";
  const mismatch = auditCatNeuronExperimentSuite(second);
  assert.ok(mismatch.errors.some(error => error.code === "protocol_result_id_mismatch"));
});

test("suite audit detects altered comparison, sensitivity and summary metadata", () => {
  const suite = runCatNeuronExperimentSuite();
  suite.comparisons.brief_play_drive.comparison.candidateProtocolId = "visual_sensory_drive";
  suite.sensitivity.baseline.runs[0].dt = 0.123;
  suite.summary.protocolCount = 99;
  const audit = auditCatNeuronExperimentSuite(suite);
  assert.equal(audit.valid, false);
  const codes = audit.errors.map(error => error.code);
  assert.ok(codes.includes("invalid_protocol_comparison"));
  assert.ok(codes.includes("invalid_sensitivity_report"));
  assert.ok(codes.includes("suite_summary_mismatch"));
});

test("suite audit rejects unsupported schema and biological overclaim labels", () => {
  assert.equal(auditCatNeuronExperimentSuite({ schema: "wrong" }).valid, false);
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  suite.interpretation.biologicalValidation = "validated";
  const audit = auditCatNeuronExperimentSuite(suite);
  assert.ok(audit.errors.some(error => error.code === "suite_evidence_label_mismatch"));
});

test("suite audit does not mutate the supplied bundle", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const before = structuredClone(suite);
  auditCatNeuronExperimentSuite(suite);
  assert.deepEqual(suite, before);
});
