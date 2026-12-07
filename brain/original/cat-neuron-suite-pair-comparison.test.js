import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { compareCatNeuronExperimentSuites } from "./cat-neuron-suite-pair-comparison.js";

test("independently generated matching suites compare exactly", () => {
  const reference = runCatNeuronExperimentSuite({ includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ includeSensitivity: false });
  const report = compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(report.schema, "digicat-neuron-suite-pair-comparison-1.0");
  assert.equal(report.valid, true);
  assert.equal(report.identical, true);
  assert.equal(report.summary.protocolCount, 4);
  assert.equal(report.summary.identicalCount, 4);
  assert.equal(report.summary.mismatchCount, 0);
  assert.equal(report.biologicalValidation, "not_performed");
});

test("a plausible output difference is reported by protocol and path", () => {
  const reference = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  candidate.results.baseline.trace[0].groups.play.meanVoltage += 0.001;
  const report = compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(report.valid, true);
  assert.equal(report.identical, false);
  assert.equal(report.summary.mismatchCount, 1);
  assert.ok(report.protocolComparisons.baseline.differences.some(item =>
    item.path.includes("meanVoltage")));
});

test("different configurations are blocked", () => {
  const reference = runCatNeuronExperimentSuite({ dt: 0.01, includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ dt: 0.005, includeSensitivity: false });
  const report = compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "suite_configuration_mismatch"));
});

test("invalid suite structure blocks comparison", () => {
  const reference = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  delete candidate.results.baseline;
  const report = compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "suite_integrity_failed"));
});

test("tampered protocol provenance blocks comparison before pairwise results", () => {
  const reference = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  candidate.results.baseline.experiment.title += " (tampered)";
  const report = compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "suite_reproducibility_failed"));
});

test("comparison does not mutate either source suite", () => {
  const reference = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const candidate = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const beforeReference = JSON.stringify(reference);
  const beforeCandidate = JSON.stringify(candidate);
  compareCatNeuronExperimentSuites(reference, candidate);
  assert.equal(JSON.stringify(reference), beforeReference);
  assert.equal(JSON.stringify(candidate), beforeCandidate);
});

test("unsupported schemas are blocked safely", () => {
  const report = compareCatNeuronExperimentSuites({}, {});
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "unsupported_suite_schema"));
});
