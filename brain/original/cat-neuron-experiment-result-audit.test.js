import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { auditCatNeuronExperimentResult } from "./cat-neuron-experiment-result-audit.js";

test("all registered experiment protocols pass output integrity audit", () => {
  for (const id of ["baseline", "brief_play_drive", "repeated_play_drive", "visual_sensory_drive"]) {
    const result = runCatNeuronExperiment(id);
    const audit = auditCatNeuronExperimentResult(result);
    assert.equal(audit.valid, true, id + ": " + JSON.stringify(audit.errors));
    assert.equal(audit.evidenceStatus, "software_output_integrity_only");
    assert.equal(audit.biologicalValidation, "not_performed");
  }
});

test("detects tampered final spike count and final time", () => {
  const result = structuredClone(runCatNeuronExperiment("brief_play_drive"));
  result.measurements.totalSpikes += 1;
  result.measurements.finalTime += 0.1;
  const audit = auditCatNeuronExperimentResult(result);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "final_spike_count_mismatch"));
  assert.ok(audit.errors.some(item => item.code === "final_time_mismatch"));
});

test("detects non-monotonic trace counters and invalid group values", () => {
  const result = structuredClone(runCatNeuronExperiment("repeated_play_drive"));
  result.trace[1].totalSpikes = -1;
  result.trace[1].groups.play.drive = 2;
  result.trace[1].groups.rest.meanRate = -1;
  const audit = auditCatNeuronExperimentResult(result);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "non_monotonic_spike_counter"));
  assert.ok(audit.errors.some(item => item.code === "invalid_group_drive"));
  assert.ok(audit.errors.some(item => item.code === "invalid_group_rate"));
});

test("rejects unsupported schemas and biological validation claims", () => {
  assert.equal(auditCatNeuronExperimentResult({ schema: "wrong" }).valid, false);
  const result = structuredClone(runCatNeuronExperiment("baseline"));
  result.evidenceStatus.biologicalValidation = "validated";
  const audit = auditCatNeuronExperimentResult(result);
  assert.ok(audit.errors.some(item => item.code === "evidence_label_mismatch"));
});

test("does not modify source experiment result", () => {
  const result = runCatNeuronExperiment("visual_sensory_drive");
  const before = JSON.stringify(result);
  auditCatNeuronExperimentResult(result);
  assert.equal(JSON.stringify(result), before);
});
