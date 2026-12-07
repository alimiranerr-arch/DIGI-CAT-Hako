import test from "node:test";
import assert from "node:assert/strict";
import { CatBiophysicalNeuronNetwork } from "./cat-biophysical-neurons.js";
import { auditCatNeuronNetwork } from "./cat-neuron-model-audit.js";

test("fresh conductance network passes structural audit without claiming biological validation", () => {
  const network = new CatBiophysicalNeuronNetwork();
  const report = auditCatNeuronNetwork(network);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.equal(report.status, "structurally_valid_with_limitations");
  assert.equal(report.summary.neurons, 96);
  assert.equal(report.summary.synapses, network.synapses.length);
  assert.equal(report.biologicalValidation, "not_performed");
  assert.equal(report.parameterCalibration, "not_available");
  assert.ok(report.warnings.some(item => item.code === "not_feline_calibrated"));
});

test("network remains structurally valid after repeated sensory and reward-driven steps", () => {
  const network = new CatBiophysicalNeuronNetwork();
  for (let i = 0; i < 240; i++) {
    network.step(1 / 60, {
      eat: i % 4 === 0 ? 0.7 : 0.1,
      play: i % 3 === 0 ? 0.6 : 0.15,
      rest: i % 5 === 0 ? 0.5 : 0.1,
      explore: 0.25,
      sensory: { visual: 0.3, sound: 0.2, touch: 0.1, smell: 0.25, balance: 0.15 }
    }, i % 2 === 0 ? 0.2 : -0.1);
  }
  const report = auditCatNeuronNetwork(network);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.ok(report.summary.totalSpikes >= 0);
  assert.ok(report.summary.queuedEvents >= 0);
});

test("audit detects invalid membrane gates and synapse references", () => {
  const network = new CatBiophysicalNeuronNetwork();
  network.neurons[0].m = 1.5;
  network.synapses[0].target = 99999;
  const report = auditCatNeuronNetwork(network);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(message => message.includes("neurons[0].m")));
  assert.ok(report.errors.some(message => message.includes("synapses[0].target")));
});

test("audit handles missing input without throwing", () => {
  const report = auditCatNeuronNetwork(null);
  assert.equal(report.valid, false);
  assert.equal(report.status, "invalid_input");
  assert.equal(report.biologicalValidation, "not_performed");
});
