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


test("network stays numerically bounded under maximum drives, long steps and reward extremes", () => {
  const network = new CatBiophysicalNeuronNetwork();
  for (let i = 0; i < 80; i++) {
    network.step(0.1, {
      eat: 1, play: 1, rest: 1, explore: 1,
      sensory: { visual: 1, sound: 1, touch: 1, smell: 1, balance: 1 }
    }, i % 2 === 0 ? 1 : -1);
  }
  const report = auditCatNeuronNetwork(network);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  for (const cell of network.neurons) {
    assert.ok(cell.m >= 0 && cell.m <= 1);
    assert.ok(cell.h >= 0 && cell.h <= 1);
    assert.ok(cell.n >= 0 && cell.n <= 1);
  }
  for (const synapse of network.synapses) {
    assert.ok(synapse.weight >= 0 && synapse.weight <= 0.4);
    assert.ok(synapse.vesiclePool >= 0 && synapse.vesiclePool <= 1);
  }
});

test("identical input sequences produce identical reduced-network states", () => {
  const a = new CatBiophysicalNeuronNetwork();
  const b = new CatBiophysicalNeuronNetwork();
  for (let i = 0; i < 90; i++) {
    const input = {
      eat: (i % 7) / 7, play: (i % 5) / 5,
      rest: (i % 3) / 3, explore: (i % 11) / 11,
      sensory: { visual: 0.2, sound: 0.4, touch: 0.1, smell: 0.3, balance: 0.5 }
    };
    const reward = i % 4 === 0 ? 0.5 : -0.15;
    a.step(1 / 60, input, reward);
    b.step(1 / 60, input, reward);
  }
  assert.deepEqual(a.snapshot(), b.snapshot());
  assert.deepEqual(a.neurons.map(cell => cell.soma), b.neurons.map(cell => cell.soma));
  assert.deepEqual(a.synapses.map(synapse => synapse.weight), b.synapses.map(synapse => synapse.weight));
});

test("plasticity-disabled network remains auditable", () => {
  const network = new CatBiophysicalNeuronNetwork({ plasticity: false });
  for (let i = 0; i < 120; i++) {
    network.step(1 / 60, { eat: 0.8, play: 0.4, rest: 0.2, explore: 0.6 }, 1);
  }
  assert.equal(network.plasticity, false);
  const report = auditCatNeuronNetwork(network);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
});
