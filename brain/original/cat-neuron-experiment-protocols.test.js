import test from "node:test";
import assert from "node:assert/strict";
import {
  CAT_NEURON_EXPERIMENT_PROTOCOLS,
  runCatNeuronExperiment
} from "./cat-neuron-experiment-protocols.js";

test("all registered in-silico protocols produce structurally audited results", () => {
  for (const id of Object.keys(CAT_NEURON_EXPERIMENT_PROTOCOLS)) {
    const result = runCatNeuronExperiment(id, { dt: 0.01, sampleInterval: 0.05 });
    assert.equal(result.schema, "digicat-neuron-experiment-result-1.0");
    assert.equal(result.experiment.protocolId, id);
    assert.equal(result.audits.networkStructureValid, true, JSON.stringify(result.audits.networkErrors));
    assert.equal(result.audits.parameterRegisterConsistent, true, JSON.stringify(result.audits.parameterErrors));
    assert.equal(result.evidenceStatus.experimentType, "software_simulation_only");
    assert.equal(result.evidenceStatus.biologicalValidation, "not_performed");
    assert.ok(result.trace.length > 0);
  }
});

test("identical protocol settings produce identical measurements and traces", () => {
  const a = runCatNeuronExperiment("brief_play_drive", { dt: 0.01, sampleInterval: 0.05 });
  const b = runCatNeuronExperiment("brief_play_drive", { dt: 0.01, sampleInterval: 0.05 });
  assert.deepEqual(a.trace, b.trace);
  assert.deepEqual(a.measurements, b.measurements);
});

test("plasticity can be disabled and is recorded in experiment metadata", () => {
  const result = runCatNeuronExperiment("repeated_play_drive", { plasticity: false });
  assert.equal(result.experiment.plasticityEnabled, false);
  assert.equal(result.audits.networkStructureValid, true);
});

test("unknown protocols and invalid numerical settings fail clearly", () => {
  assert.throws(() => runCatNeuronExperiment("not-a-protocol"), /unknown experiment protocol/);
  assert.throws(() => runCatNeuronExperiment("baseline", { dt: 0 }), /dt must be/);
  assert.throws(() => runCatNeuronExperiment("baseline", { dt: 0.01, sampleInterval: 0.001 }), /sampleInterval/);
});

test("experiment outputs never claim that software traces are feline measurements", () => {
  const result = runCatNeuronExperiment("visual_sensory_drive");
  assert.equal(result.evidenceStatus.felineParameterCalibration, "not_available");
  assert.match(result.evidenceStatus.interpretation, /not measured cat physiology/);
});
