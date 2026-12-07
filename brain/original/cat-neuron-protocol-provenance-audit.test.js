import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { auditCatNeuronProtocolProvenance } from "./cat-neuron-protocol-provenance-audit.js";

test("all registered protocols pass input provenance audit", () => {
  for (const id of ["baseline", "brief_play_drive", "repeated_play_drive", "visual_sensory_drive"]) {
    const result = runCatNeuronExperiment(id);
    const audit = auditCatNeuronProtocolProvenance(result);
    assert.equal(audit.valid, true, id + ": " + JSON.stringify(audit.errors));
    assert.equal(audit.protocolId, id);
    assert.equal(audit.biologicalValidation, "not_performed");
  }
});

test("audit detects altered stimulus timing, channel values and extra inputs", () => {
  const result = runCatNeuronExperiment("brief_play_drive");
  result.experiment.stimuli[0].start = 0.11;
  result.experiment.stimuli[0].drives.play = 0.9;
  result.experiment.stimuli.push({ start: 0.3, end: 0.4, drives: { eat: 0.2 }, sensory: {} });
  const audit = auditCatNeuronProtocolProvenance(result);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "protocol_stimuli_mismatch"));
});

test("audit detects changed protocol identity, descriptive metadata and duration", () => {
  const result = runCatNeuronExperiment("visual_sensory_drive");
  result.experiment.protocolId = "unknown_protocol";
  result.experiment.title = "invented";
  result.experiment.description = "invented";
  result.experiment.duration = 99;
  const audit = auditCatNeuronProtocolProvenance(result);
  const codes = audit.errors.map(item => item.code);
  assert.ok(codes.includes("unknown_registered_protocol"));
});

test("audit rejects invalid execution metadata and biological overclaim labels", () => {
  const result = runCatNeuronExperiment("baseline");
  result.experiment.dt = -1;
  result.experiment.plasticityEnabled = "yes";
  result.evidenceStatus.biologicalValidation = "validated";
  const audit = auditCatNeuronProtocolProvenance(result);
  const codes = audit.errors.map(item => item.code);
  assert.ok(codes.includes("invalid_execution_timing"));
  assert.ok(codes.includes("invalid_plasticity_setting"));
  assert.ok(codes.includes("evidence_label_mismatch"));
});

test("audit does not mutate the original experiment result", () => {
  const result = runCatNeuronExperiment("repeated_play_drive");
  const before = JSON.stringify(result);
  auditCatNeuronProtocolProvenance(result);
  assert.equal(JSON.stringify(result), before);
});

test("unsupported result schema is rejected", () => {
  const audit = auditCatNeuronProtocolProvenance({ schema: "other" });
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "unsupported_result_schema"));
});
