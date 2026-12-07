import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { auditCatNeuronSuiteReproducibility } from "./cat-neuron-suite-reproducibility-audit.js";

test("all protocols in a valid suite reproduce exactly", () => {
  const suite = runCatNeuronExperimentSuite();
  const before = JSON.stringify(suite);
  const report = auditCatNeuronSuiteReproducibility(suite);
  assert.equal(report.schema, "digicat-neuron-suite-reproducibility-audit-1.0");
  assert.equal(report.valid, true);
  assert.equal(report.reproducible, true);
  assert.equal(report.summary.protocolCount, 4);
  assert.equal(report.summary.reproducedCount, 4);
  assert.equal(report.summary.mismatchCount, 0);
  assert.equal(report.summary.blockedCount, 0);
  assert.equal(report.biologicalValidation, "not_performed");
  assert.equal(JSON.stringify(suite), before);
});

test("tampered protocol provenance is blocked for that protocol", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline", "visual_sensory_drive"], includeSensitivity: false });
  suite.results.visual_sensory_drive.experiment.stimuli[0].sensory.visual = 0.01;
  const report = auditCatNeuronSuiteReproducibility(suite);
  assert.equal(report.valid, false);
  assert.equal(report.reproducible, false);
  assert.equal(report.summary.reproducedCount, 1);
  assert.equal(report.summary.blockedCount, 1);
  assert.equal(report.protocolAudits.visual_sensory_drive.blocked, true);
});

test("changed experiment output is reported as a mismatch, not silently accepted", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  suite.results.baseline.trace[0].groups.play.meanVoltage += 0.001;
  const report = auditCatNeuronSuiteReproducibility(suite);
  assert.equal(report.valid, true);
  assert.equal(report.reproducible, false);
  assert.equal(report.summary.mismatchCount, 1);
  assert.equal(report.summary.blockedCount, 0);
});

test("invalid suite structure blocks every rerun", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  delete suite.results.baseline;
  const report = auditCatNeuronSuiteReproducibility(suite);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.equal(report.summary.protocolCount, 0);
  assert.equal(Object.keys(report.protocolAudits).length, 0);
  assert.ok(report.errors.some(item => item.code === "suite_integrity_failed"));
});

test("suite source is not mutated by the reproducibility audit", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["brief_play_drive"], includeSensitivity: false });
  const before = JSON.stringify(suite);
  auditCatNeuronSuiteReproducibility(suite);
  assert.equal(JSON.stringify(suite), before);
});

test("report makes no biological validation claim", () => {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  const report = auditCatNeuronSuiteReproducibility(suite);
  assert.equal(report.evidenceStatus, "software_suite_rerun_reproducibility_only");
  assert.equal(report.biologicalValidation, "not_performed");
  assert.match(report.statement, /do not establish feline physiological accuracy/);
});
