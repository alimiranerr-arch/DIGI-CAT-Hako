// DIGI-CAT Etap 26: transparent register of implemented neuron-model assumptions.
// Every value below is a software choice, not a measured feline physiological parameter.
// Do not use this register as a biological calibration dataset.

const assumption = (id, value, unit, implementationLocation, note) => Object.freeze({
  id, value, unit, sourceType: "implementation_assumption",
  evidenceStatus: "illustrative_not_feline_fitted",
  biologicalMeasurement: false,
  sourceReferences: Object.freeze([]),
  implementationLocation,
  note
});

export const CAT_NEURON_PARAMETER_REGISTER = Object.freeze({
  schema: "digicat-neuron-parameter-register-1.0",
  speciesContext: "feline-inspired computational prototype",
  calibrationStatus: "not_calibrated_to_feline_measurements",
  parameters: Object.freeze([
    assumption("resting_membrane_potential", -65, "mV", "REST", "Shared baseline used by the reduced simulator."),
    assumption("spike_threshold", -50, "mV", "THRESHOLD", "Simplified fixed spike threshold."),
    assumption("reset_potential", -68, "mV", "spike reset", "Post-spike reset value."),
    assumption("membrane_time_constant", 0.020, "s", "membrane integration", "Effective integration constant in the reduced voltage equation."),
    assumption("target_integration_substep", 0.0025, "s", "step()", "Numerical substep target, not a biological timescale claim."),
    assumption("maximum_external_step", 0.1, "s", "step()", "Software input clamp for one call."),
    assumption("sodium_reversal_potential", 55, "mV", "sodiumCurrent", "Illustrative reversal potential."),
    assumption("potassium_reversal_potential", -90, "mV", "potassiumCurrent", "Illustrative reversal potential."),
    assumption("excitatory_reversal_potential", 0, "mV", "synapticCurrent", "Shared AMPA/NMDA driving-force proxy."),
    assumption("gaba_a_reversal_potential", -75, "mV", "synapticCurrent", "Simplified inhibitory reversal proxy."),
    assumption("gaba_b_reversal_potential", -90, "mV", "synapticCurrent", "Simplified slow inhibitory reversal proxy."),
    assumption("nmda_block_offset", 0.28, "dimensionless", "nmdaVoltageBlock()", "Voltage-dependent magnesium-block approximation coefficient."),
    assumption("nmda_block_slope", 0.062, "per mV", "nmdaVoltageBlock()", "Voltage-dependent magnesium-block approximation coefficient.")
  ]),
  cellTypes: Object.freeze({
    pyramidal: Object.freeze({ sodiumConductance: 90, potassiumConductance: 28, gateTimeConstant: 0.0028, myelinatedProxy: true }),
    interneuron: Object.freeze({ sodiumConductance: 105, potassiumConductance: 38, gateTimeConstant: 0.0015, myelinatedProxy: false }),
    relay: Object.freeze({ sodiumConductance: 82, potassiumConductance: 25, gateTimeConstant: 0.0035, myelinatedProxy: true }),
    motor: Object.freeze({ sodiumConductance: 95, potassiumConductance: 32, gateTimeConstant: 0.0022, myelinatedProxy: true })
  }),
  interpretationLimits: Object.freeze([
    "No parameter in this register is claimed to be measured from a cat.",
    "The register documents code assumptions and supports reproducibility; it does not validate physiological realism.",
    "Myelination flags and conduction delays are simplified software proxies, not region- or axon-specific feline measurements.",
    "The model does not represent a complete feline connectome or a complete census of feline neuron classes.",
    "A future calibration must cite the exact species, brain area, preparation, measurement, units, and uncertainty for each fitted parameter."
  ])
});

export function auditCatNeuronParameterRegister(network, register = CAT_NEURON_PARAMETER_REGISTER) {
  const errors = [];
  const warnings = [];
  if (!network || !Array.isArray(network.neurons)) {
    return {
      schema: "digicat-neuron-parameter-audit-1.0",
      valid: false,
      errors: ["network.neurons must be an array"],
      warnings,
      calibrationStatus: "not_calibrated_to_feline_measurements",
      biologicalValidation: "not_performed"
    };
  }
  if (!register || register.schema !== "digicat-neuron-parameter-register-1.0") {
    errors.push("unsupported parameter register schema");
  }
  if (register?.calibrationStatus !== "not_calibrated_to_feline_measurements") {
    errors.push("register must state that feline calibration is unavailable");
  }
  if (!Array.isArray(register?.parameters) || register.parameters.length === 0) {
    errors.push("register.parameters must be a non-empty array");
  } else {
    const ids = new Set();
    for (const [index, item] of register.parameters.entries()) {
      if (!item || typeof item.id !== "string" || !item.id) errors.push("parameters[" + index + "].id is required");
      else if (ids.has(item.id)) errors.push("duplicate parameter id: " + item.id);
      else ids.add(item.id);
      if (typeof item.value !== "number" || !Number.isFinite(item.value)) errors.push("parameters[" + index + "].value must be finite");
      if (item.evidenceStatus !== "illustrative_not_feline_fitted") errors.push("parameters[" + index + "] must remain marked illustrative");
      if (item.biologicalMeasurement !== false) errors.push("parameters[" + index + "] cannot claim a biological measurement");
      if (!Array.isArray(item.sourceReferences) || item.sourceReferences.length !== 0) errors.push("parameters[" + index + "] must not invent biological source references");
    }
  }

  const actualCounts = {};
  const mismatches = [];
  for (const [index, neuron] of network.neurons.entries()) {
    if (!neuron || typeof neuron.type !== "string") {
      errors.push("neurons[" + index + "] has no type");
      continue;
    }
    actualCounts[neuron.type] = (actualCounts[neuron.type] || 0) + 1;
    const expected = register?.cellTypes?.[neuron.type];
    if (!expected) {
      errors.push("no registered parameter assumptions for cell type: " + neuron.type);
      continue;
    }
    if (neuron.channelConductance?.sodium !== expected.sodiumConductance) mismatches.push(neuron.type + ".sodiumConductance");
    if (neuron.channelConductance?.potassium !== expected.potassiumConductance) mismatches.push(neuron.type + ".potassiumConductance");
    if (neuron.myelinated !== expected.myelinatedProxy) mismatches.push(neuron.type + ".myelinatedProxy");
  }
  if (mismatches.length) errors.push("implemented cell parameters differ from register: " + [...new Set(mismatches)].join(", "));
  if (Object.keys(register?.cellTypes || {}).some(type => !actualCounts[type])) {
    warnings.push("one or more registered cell types are not instantiated in this network");
  }
  warnings.push("The register documents implementation assumptions only; biological parameter calibration has not been performed.");

  return {
    schema: "digicat-neuron-parameter-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      registeredParameters: Array.isArray(register?.parameters) ? register.parameters.length : 0,
      instantiatedNeurons: network.neurons.length,
      instantiatedCellTypes: actualCounts,
      checkedCellTypeParameterFamilies: ["sodiumConductance", "potassiumConductance", "myelinatedProxy"]
    },
    calibrationStatus: "not_calibrated_to_feline_measurements",
    biologicalValidation: "not_performed",
    note: "A passing audit verifies register integrity and selected code-to-register matches only; it is not evidence of biological accuracy."
  };
}
