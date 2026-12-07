// Audits whether generic simulator cell roles are being over-interpreted as
// experimentally observed feline firing classes. This module does not alter dynamics.
import { FELINE_CORTICAL_FIRING_REFERENCE } from "./cat-feline-firing-reference.js";

export const SIMULATOR_CELL_ROLE_EVIDENCE = Object.freeze({
  pyramidal: Object.freeze({
    role: "generic excitatory projection-cell proxy",
    firingClass: null,
    mapping: "not_assigned",
    reason: "Pyramidal morphology alone does not determine a firing-pattern class; no layer- and area-specific calibration is implemented."
  }),
  interneuron: Object.freeze({
    role: "generic inhibitory interneuron proxy",
    firingClass: null,
    mapping: "not_assigned",
    reason: "Inhibition/GABA metadata does not prove fast-spiking physiology; feline interneuron subtypes are not represented."
  }),
  relay: Object.freeze({
    role: "generic sensory relay proxy",
    firingClass: null,
    mapping: "not_assigned",
    reason: "This simulator role is a computational abstraction, not a validated feline cortical firing class."
  }),
  motor: Object.freeze({
    role: "generic motor/projection proxy",
    firingClass: null,
    mapping: "not_assigned",
    reason: "Motor output role does not establish a specific layer-V pyramidal electrophysiological phenotype."
  })
});

export function auditNeuronEvidenceMapping(network, reference = FELINE_CORTICAL_FIRING_REFERENCE) {
  const errors = [];
  const warnings = [];
  if (!network || !Array.isArray(network.neurons)) {
    return {
      schema: "digicat-neuron-evidence-mapping-audit-1.0",
      valid: false,
      errors: ["network.neurons must be an array"],
      warnings,
      biologicalValidation: "not_performed"
    };
  }
  if (!reference || reference.schema !== "digicat-feline-cortical-firing-reference-1.0") {
    errors.push("a supported feline firing reference is required");
  }
  const counts = {};
  const unrecognized = [];
  for (const [index, neuron] of network.neurons.entries()) {
    if (!neuron || typeof neuron !== "object" || typeof neuron.type !== "string") {
      errors.push("neurons[" + index + "] has no valid type");
      continue;
    }
    counts[neuron.type] = (counts[neuron.type] || 0) + 1;
    if (!SIMULATOR_CELL_ROLE_EVIDENCE[neuron.type] && !unrecognized.includes(neuron.type)) {
      unrecognized.push(neuron.type);
    }
  }
  for (const type of unrecognized) errors.push("unregistered simulator cell role: " + type);
  const roles = Object.entries(counts).map(([type, count]) => {
    const evidence = SIMULATOR_CELL_ROLE_EVIDENCE[type];
    return {
      type,
      count,
      role: evidence?.role || "unknown",
      mapping: evidence?.mapping || "unknown",
      firingClass: evidence?.firingClass || null,
      reason: evidence?.reason || "No evidence mapping is registered."
    };
  });
  if (roles.some(role => role.mapping !== "directly_supported")) {
    warnings.push({
      code: "no_direct_firing_class_mapping",
      message: "Generic simulator cell roles are not calibrated to the cited feline firing classes."
    });
  }
  return {
    schema: "digicat-neuron-evidence-mapping-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    roles,
    observedFelineFiringClasses: Object.keys(reference?.classes || {}),
    mappedSimulatorTypes: roles.filter(role => role.mapping === "directly_supported").length,
    unmappedSimulatorTypes: roles.filter(role => role.mapping !== "directly_supported").length,
    biologicalValidation: "not_performed",
    parameterCalibration: "not_available",
    note: "A null mapping is intentional: missing evidence must not be replaced with a guessed biological identity."
  };
}
