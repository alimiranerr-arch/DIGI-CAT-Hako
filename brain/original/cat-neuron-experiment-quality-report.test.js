import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";

function makeSuite(options = {}) {
  return runCatNeuronExperimentSuite({
    protocolIds: ["baseline"],
    includeSensitivity: false,
    ...options
  });
}

test("quality report separates integrity, rerun, and sensitivity status", () => {
  const report = createCatNeuronExperimentQualityReport(makeSuite());
  assert.equal(report.valid, true);
  assert.equal(report.blocked, false);
  assert.equal(report.summary.protocolCount, 1);
  assert.equal(report.summary.integrityPassCount, 1);
  assert.equal(report.summary.reproducedCount, 1);
  assert.equal(report.protocols.baseline.outputIntegrity.valid, true);
  assert.equal(report.protocols.baseline.deterministicRepeatability.reproducible, true);
  assert.equal(report.protocols.baseline.timeStepSensitivity.included, false);
  assert.equal(report.biologicalReliabilityScore, null);
  assert.equal(report.biologicalValidation, "not_performed");
});

test("time-step sensitivity is reported without a convergence claim", () => {
  const suite = makeSuite({ includeSensitivity: true, sensitivityDts: [0.01] });
  const report = createCatNeuronExperimentQualityReport(suite);
  assert.equal(report.valid, true);
  assert.equal(report.protocols.baseline.timeStepSensitivity.included, true);
  assert.deepEqual(report.protocols.baseline.timeStepSensitivity.testedDts, [0.01]);
  assert.equal(report.protocols.baseline.timeStepSensitivity.convergenceAssessed, false);
});

test("invalid suite is blocked before quality reporting", () => {
  const suite = makeSuite();
  delete suite.results.baseline;
  const report = createCatNeuronExperimentQualityReport(suite);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.equal(report.errors[0].code, "suite_integrity_failed");
});

test("unsupported schema is rejected", () => {
  const report = createCatNeuronExperimentQualityReport({ schema: "wrong" });
  assert.equal(report.blocked, true);
  assert.equal(report.errors[0].code, "unsupported_suite_schema");
});

test("source suite is not modified", () => {
  const suite = makeSuite();
  const before = JSON.stringify(suite);
  createCatNeuronExperimentQualityReport(suite);
  assert.equal(JSON.stringify(suite), before);
});
