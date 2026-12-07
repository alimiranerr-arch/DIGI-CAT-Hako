// DIGI-CAT Etap 33: verify experiment input provenance against registered protocols.
// This checks declared software inputs, not whether a protocol models feline biology.

import { CAT_NEURON_EXPERIMENT_PROTOCOLS } from "./cat-neuron-experiment-protocols.js";

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ":" + canonical(value[key])
    ).join(",") + "}";
  }
  return JSON.stringify(value);
}

export function auditCatNeuronProtocolProvenance(result) {
  const errors = [];
  const add = (code, message) => errors.push({ code, message });
  const experiment = result?.experiment;
  const protocolId = experiment?.protocolId;
  const registered = CAT_NEURON_EXPERIMENT_PROTOCOLS[protocolId];

  if (!result || result.schema !== "digicat-neuron-experiment-result-1.0") {
    add("unsupported_result_schema", "Result must use digicat-neuron-experiment-result-1.0");
  }
  if (!registered) {
    add("unknown_registered_protocol", "Experiment protocolId is not present in the protocol registry");
  } else {
    if (experiment.title !== registered.title) {
      add("protocol_title_mismatch", "Experiment title differs from the registered protocol");
    }
    if (experiment.description !== registered.description) {
      add("protocol_description_mismatch", "Experiment description differs from the registered protocol");
    }
    if (experiment.duration !== registered.duration) {
      add("protocol_duration_mismatch", "Experiment duration differs from the registered protocol");
    }
    const expectedStimuli = registered.stimuli.map(item => ({
      start: item.start,
      end: item.end,
      drives: { ...item.drives },
      sensory: { ...item.sensory }
    }));
    if (canonical(experiment.stimuli) !== canonical(expectedStimuli)) {
      add("protocol_stimuli_mismatch", "Recorded stimulus intervals or input channels differ from the registered protocol");
    }
  }

  if (typeof experiment?.dt !== "number" || !Number.isFinite(experiment.dt) ||
      experiment.dt <= 0 || experiment.dt > 0.1 ||
      typeof experiment?.sampleInterval !== "number" ||
      !Number.isFinite(experiment.sampleInterval) ||
      experiment.sampleInterval < experiment.dt) {
    add("invalid_execution_timing", "Recorded integration and sample intervals are invalid");
  }
  if (typeof experiment?.plasticityEnabled !== "boolean") {
    add("invalid_plasticity_setting", "Recorded plasticity setting must be boolean");
  }
  if (result?.evidenceStatus?.experimentType !== "software_simulation_only" ||
      result?.evidenceStatus?.biologicalValidation !== "not_performed") {
    add("evidence_label_mismatch", "Result must retain software-only and biologically unvalidated labels");
  }

  return {
    schema: "digicat-neuron-protocol-provenance-audit-1.0",
    valid: errors.length === 0,
    protocolId: typeof protocolId === "string" ? protocolId : null,
    registeredProtocolFound: Boolean(registered),
    errors,
    summary: {
      errorCount: errors.length,
      checkedFields: ["protocolId", "title", "description", "duration", "stimuli", "dt", "sampleInterval", "plasticityEnabled", "evidenceStatus"]
    },
    evidenceStatus: "registered_software_input_provenance_only",
    biologicalValidation: "not_performed",
    statement: "A passing audit confirms that recorded software inputs match the local protocol registry. It does not validate feline physiology, behavior, learning, consciousness, or the scientific suitability of the protocol."
  };
}
