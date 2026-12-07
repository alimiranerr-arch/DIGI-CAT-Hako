import test from "node:test";
import assert from "node:assert/strict";
import { CatBiophysicalNeuronNetwork } from "./cat-biophysical-neurons.js";
import {
  CAT_NEURON_PARAMETER_REGISTER,
  auditCatNeuronParameterRegister
} from "./cat-neuron-parameter-register.js";

test("parameter register labels every numeric assumption as illustrative, not feline data", () => {
  assert.equal(CAT_NEURON_PARAMETER_REGISTER.schema, "digicat-neuron-parameter-register-1.0");
  assert.equal(CAT_NEURON_PARAMETER_REGISTER.calibrationStatus, "not_calibrated_to_feline_measurements");
  assert.ok(CAT_NEURON_PARAMETER_REGISTER.parameters.length >= 10);
  for (const parameter of CAT_NEURON_PARAMETER_REGISTER.parameters) {
    assert.equal(parameter.evidenceStatus, "illustrative_not_feline_fitted");
    assert.equal(parameter.biologicalMeasurement, false);
    assert.deepEqual(parameter.sourceReferences, []);
  }
});

test("register audit passes for the current implementation and keeps biological validation unperformed", () => {
  const network = new CatBiophysicalNeuronNetwork();
  const report = auditCatNeuronParameterRegister(network);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.equal(report.calibrationStatus, "not_calibrated_to_feline_measurements");
  assert.equal(report.biologicalValidation, "not_performed");
  assert.equal(report.summary.instantiatedNeurons, 96);
  assert.deepEqual(report.summary.instantiatedCellTypes, { interneuron: 8, relay: 8, motor: 8, pyramidal: 72 });
});

test("audit detects code-to-register drift in channel conductance assumptions", () => {
  const network = new CatBiophysicalNeuronNetwork();
  network.neurons.find(cell => cell.type === "pyramidal").channelConductance.sodium += 1;
  const report = auditCatNeuronParameterRegister(network);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(error => error.includes("pyramidal.sodiumConductance")));
});

test("audit rejects a register that labels an assumption as a biological measurement", () => {
  const network = new CatBiophysicalNeuronNetwork();
  const broken = {
    ...CAT_NEURON_PARAMETER_REGISTER,
    parameters: CAT_NEURON_PARAMETER_REGISTER.parameters.map((item, index) =>
      index === 0 ? { ...item, biologicalMeasurement: true } : item)
  };
  const report = auditCatNeuronParameterRegister(network, broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(error => error.includes("cannot claim a biological measurement")));
});

test("audit rejects duplicate parameter identifiers", () => {
  const network = new CatBiophysicalNeuronNetwork();
  const first = CAT_NEURON_PARAMETER_REGISTER.parameters[0];
  const broken = {
    ...CAT_NEURON_PARAMETER_REGISTER,
    parameters: [...CAT_NEURON_PARAMETER_REGISTER.parameters, { ...first }]
  };
  const report = auditCatNeuronParameterRegister(network, broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(error => error.includes("duplicate parameter id")));
});

test("missing network is rejected without throwing", () => {
  const report = auditCatNeuronParameterRegister(null);
  assert.equal(report.valid, false);
  assert.equal(report.biologicalValidation, "not_performed");
});
