import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";

test("default suite runs every registered protocol and audits every result", () => {
  const suite = runCatNeuronExperimentSuite();
  assert.equal(suite.schema, "digicat-neuron-experiment-suite-1.0");
  assert.deepEqual(suite.configuration.protocolIds, [
    "baseline", "brief_play_drive", "repeated_play_drive", "visual_sensory_drive"
  ]);
  assert.equal(suite.summary.protocolCount, 4);
  assert.equal(suite.summary.validOutputCount, 4);
  assert.equal(suite.summary.comparisonCount, 3);
  assert.equal(suite.summary.sensitivityAuditCount, 4);
  for (const audit of Object.values(suite.outputAudits)) assert.equal(audit.valid, true);
  for (const comparison of Object.values(suite.comparisons)) {
    assert.equal(comparison.interpretation.biologicalValidation, "not_performed");
    assert.ok(comparison.comparison.matchedSampleCount >= 2);
  }
  for (const sensitivity of Object.values(suite.sensitivity)) {
    assert.equal(sensitivity.interpretation.biologicalValidation, "not_performed");
    assert.equal(sensitivity.runs.length, 3);
  }
  assert.equal(suite.interpretation.biologicalValidation, "not_performed");
});

test("suite can run a selected protocol without sensitivity work", () => {
  const suite = runCatNeuronExperimentSuite({
    protocolIds: ["brief_play_drive"],
    includeSensitivity: false
  });
  assert.equal(suite.summary.protocolCount, 1);
  assert.equal(suite.summary.comparisonCount, 0);
  assert.equal(suite.summary.sensitivityAuditCount, 0);
  assert.equal(suite.configuration.baselineProtocolId, "brief_play_drive");
  assert.equal(suite.outputAudits.brief_play_drive.valid, true);
});

test("suite rejects invalid protocol lists and incompatible numerical settings", () => {
  assert.throws(() => runCatNeuronExperimentSuite({ protocolIds: [] }), /protocolIds/);
  assert.throws(() => runCatNeuronExperimentSuite({ protocolIds: ["unknown"] }), /protocolIds/);
  assert.throws(() => runCatNeuronExperimentSuite({ protocolIds: ["baseline", "baseline"] }), /protocolIds/);
  assert.throws(() => runCatNeuronExperimentSuite({ dt: 0 }), /dt/);
  assert.throws(() => runCatNeuronExperimentSuite({ dt: 0.02, sampleInterval: 0.01 }), /sampleInterval/);
  assert.throws(() => runCatNeuronExperimentSuite({ sensitivityDts: [0.02, 0.02] }), /sensitivityDts/);
  assert.throws(() => runCatNeuronExperimentSuite({ sensitivityDts: [0.1], sampleInterval: 0.05 }), /sensitivityDts/);
});

test("repeated suite execution is deterministic for key output summaries", () => {
  const options = { protocolIds: ["baseline", "brief_play_drive"], includeSensitivity: false };
  const first = runCatNeuronExperimentSuite(options);
  const second = runCatNeuronExperimentSuite(options);
  for (const id of options.protocolIds) {
    assert.deepEqual(first.results[id].measurements, second.results[id].measurements);
  }
  assert.deepEqual(first.comparisons, second.comparisons);
});
