import test from "node:test";
import assert from "node:assert/strict";
import { CatBiophysicalNeuronNetwork } from "./cat-biophysical-neurons.js";
import { auditNeuronEvidenceMapping } from "./cat-neuron-evidence-mapping.js";

test("current generic neuron roles are explicitly not mislabelled as feline firing classes", () => {
  const network = new CatBiophysicalNeuronNetwork({ plasticity: false });
  const report = auditNeuronEvidenceMapping(network);
  assert.equal(report.valid, true);
  assert.equal(report.mappedSimulatorTypes, 0);
  assert.equal(report.unmappedSimulatorTypes, 4);
  assert.ok(report.roles.every(role => role.firingClass === null));
  assert.ok(report.warnings.some(warning => warning.code === "no_direct_firing_class_mapping"));
});

test("mapping audit reports the actual type counts", () => {
  const network = new CatBiophysicalNeuronNetwork({ plasticity: false });
  const report = auditNeuronEvidenceMapping(network);
  const total = report.roles.reduce((sum, role) => sum + role.count, 0);
  assert.equal(total, network.neurons.length);
});

test("unknown simulator cell roles fail closed", () => {
  const report = auditNeuronEvidenceMapping({ neurons: [{ type: "invented_cell" }] });
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(error => error.includes("unregistered simulator cell role")));
});

test("missing network is rejected", () => {
  const report = auditNeuronEvidenceMapping(null);
  assert.equal(report.valid, false);
  assert.equal(report.biologicalValidation, "not_performed");
});
