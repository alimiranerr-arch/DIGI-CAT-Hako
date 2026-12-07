import test from "node:test";
import assert from "node:assert/strict";
import { auditCatNeuronTimeStepSensitivity } from "./cat-neuron-timestep-sensitivity.js";

test("time-step audit reports reproducible runs and metric deltas", () => {
  const result = auditCatNeuronTimeStepSensitivity("brief_play_drive", {
    referenceDt: 0.01,
    candidateDts: [0.02, 0.01, 0.005],
    sampleInterval: 0.05
  });
  assert.equal(result.schema, "digicat-neuron-timestep-sensitivity-1.0");
  assert.equal(result.experiment.protocolId, "brief_play_drive");
  assert.equal(result.runs.length, 3);
  assert.equal(result.runs[1].differencesFromReference.totalSpikes.absoluteDelta, 0);
  assert.equal(result.runs[1].dt, result.reference.dt);
  assert.deepEqual(Object.keys(result.runs[0].differencesFromReference.groups).sort(),
    ["eat", "explore", "play", "rest"]);
  assert.equal(result.interpretation.convergenceClaim, "not_assessed");
  assert.equal(result.interpretation.biologicalValidation, "not_performed");
});

test("same time-step and settings reproduce identical summary metrics", () => {
  const result = auditCatNeuronTimeStepSensitivity("baseline", {
    referenceDt: 0.01,
    candidateDts: [0.01],
    sampleInterval: 0.05
  });
  assert.deepEqual(result.runs[0].summary, result.reference.summary);
  for (const group of Object.values(result.runs[0].differencesFromReference.groups)) {
    for (const value of Object.values(group)) assert.equal(value.absoluteDelta, 0);
  }
});

test("plasticity setting is applied consistently to all runs", () => {
  const result = auditCatNeuronTimeStepSensitivity("visual_sensory_drive", {
    referenceDt: 0.01,
    candidateDts: [0.005, 0.01],
    sampleInterval: 0.05,
    plasticity: false
  });
  assert.equal(result.experiment.plasticityEnabled, false);
});

test("rejects invalid protocol and time-step settings", () => {
  assert.throws(() => auditCatNeuronTimeStepSensitivity("missing"), /unknown experiment protocol/);
  assert.throws(() => auditCatNeuronTimeStepSensitivity("", {}), /protocolId/);
  assert.throws(() => auditCatNeuronTimeStepSensitivity("baseline", { referenceDt: 0 }), /referenceDt/);
  assert.throws(() => auditCatNeuronTimeStepSensitivity("baseline", { candidateDts: [] }), /non-empty array/);
  assert.throws(() => auditCatNeuronTimeStepSensitivity("baseline", { candidateDts: [0.01, 0.01] }), /duplicates/);
  assert.throws(() => auditCatNeuronTimeStepSensitivity("baseline", {
    referenceDt: 0.01, candidateDts: [0.06], sampleInterval: 0.05
  }), /sampleInterval/);
});

test("output never claims biological validation or numerical convergence", () => {
  const result = auditCatNeuronTimeStepSensitivity("repeated_play_drive");
  assert.equal(result.interpretation.biologicalValidation, "not_performed");
  assert.equal(result.interpretation.convergenceClaim, "not_assessed");
  assert.match(result.interpretation.statement, /do not establish numerical convergence/);
});
