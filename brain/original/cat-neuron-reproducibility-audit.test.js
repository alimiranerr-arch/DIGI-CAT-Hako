import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { verifyCatNeuronExperimentReproducibility } from "./cat-neuron-reproducibility-audit.js";

test("all registered protocols reproduce exactly from their recorded settings", () => {
  for (const id of ["baseline", "brief_play_drive", "repeated_play_drive", "visual_sensory_drive"]) {
    const result = runCatNeuronExperiment(id);
    const audit = verifyCatNeuronExperimentReproducibility(result);
    assert.equal(audit.valid, true, id);
    assert.equal(audit.reproducible, true, id + ": " + JSON.stringify(audit.differences));
    assert.equal(audit.checksums.original, audit.checksums.rerun);
    assert.equal(audit.biologicalValidation, "not_performed");
  }
});

test("rerun uses recorded numerical and plasticity settings", () => {
  const result = runCatNeuronExperiment("brief_play_drive", {
    dt: 0.02, sampleInterval: 0.1, plasticity: false
  });
  const audit = verifyCatNeuronExperimentReproducibility(result);
  assert.equal(audit.reproducible, true);
  assert.deepEqual(audit.manifest, {
    protocolId: "brief_play_drive",
    dt: 0.02,
    sampleInterval: 0.1,
    plasticityEnabled: false,
    duration: result.experiment.duration,
    neuronCount: result.softwareModel.neuronCount,
    synapseCount: result.softwareModel.synapseCount
  });
});

test("provenance-tampered inputs block the rerun", () => {
  const result = runCatNeuronExperiment("visual_sensory_drive");
  result.experiment.stimuli[0].sensory.visual = 0.01;
  const audit = verifyCatNeuronExperimentReproducibility(result);
  assert.equal(audit.valid, false);
  assert.equal(audit.reproducible, false);
  assert.equal(audit.blocked, true);
  assert.equal(audit.provenance.valid, false);
});

test("modified output is detected by exact rerun comparison", () => {
  const result = runCatNeuronExperiment("baseline");
  result.trace[0].totalSpikes += 1;
  const audit = verifyCatNeuronExperimentReproducibility(result);
  assert.equal(audit.valid, true);
  assert.equal(audit.reproducible, false);
  assert.ok(audit.differences.some(item => item.path.includes("totalSpikes")));
  assert.notEqual(audit.checksums.original, audit.checksums.rerun);
});

test("audit leaves original result unchanged", () => {
  const result = runCatNeuronExperiment("repeated_play_drive");
  const before = JSON.stringify(result);
  verifyCatNeuronExperimentReproducibility(result);
  assert.equal(JSON.stringify(result), before);
});

test("audit reports that its checksum is non-cryptographic", () => {
  const audit = verifyCatNeuronExperimentReproducibility(runCatNeuronExperiment("baseline"));
  assert.equal(audit.checksums.algorithm, "fnv1a-32-non-cryptographic");
});
