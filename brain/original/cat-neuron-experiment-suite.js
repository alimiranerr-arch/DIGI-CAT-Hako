// DIGI-CAT Etap 31: unified deterministic in-silico experiment suite.
// Runs the registered software protocols, audits each output, compares each
// driven protocol with baseline, and optionally checks time-step sensitivity.
// This is software QA and numerical robustness work, not biological validation.

import { CAT_NEURON_EXPERIMENT_PROTOCOLS, runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { compareCatNeuronExperiments } from "./cat-neuron-experiment-comparison.js";
import { auditCatNeuronExperimentResult } from "./cat-neuron-experiment-result-audit.js";
import { auditCatNeuronTimeStepSensitivity } from "./cat-neuron-timestep-sensitivity.js";

const DEFAULT_PROTOCOLS = Object.freeze(Object.keys(CAT_NEURON_EXPERIMENT_PROTOCOLS));

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function runCatNeuronExperimentSuite(options = {}) {
  const protocolIds = options.protocolIds ?? [...DEFAULT_PROTOCOLS];
  const dt = options.dt ?? 0.01;
  const sampleInterval = options.sampleInterval ?? 0.05;
  const plasticity = options.plasticity !== false;
  const includeSensitivity = options.includeSensitivity !== false;
  const sensitivityDts = options.sensitivityDts ?? [0.02, 0.01, 0.005];

  if (!Array.isArray(protocolIds) || protocolIds.length === 0 ||
      protocolIds.some(id => typeof id !== "string" || !CAT_NEURON_EXPERIMENT_PROTOCOLS[id]) ||
      new Set(protocolIds).size !== protocolIds.length) {
    throw new TypeError("protocolIds must be a non-empty list of unique registered protocol IDs");
  }
  if (!finite(dt) || dt <= 0 || dt > 0.1 ||
      !finite(sampleInterval) || sampleInterval < dt) {
    throw new RangeError("dt must be in (0, 0.1] and sampleInterval must be >= dt");
  }
  if (includeSensitivity &&
      (!Array.isArray(sensitivityDts) || sensitivityDts.length === 0 ||
       sensitivityDts.some(value => !finite(value) || value <= 0 || value > 0.1 || value > sampleInterval) ||
       new Set(sensitivityDts).size !== sensitivityDts.length)) {
    throw new RangeError("sensitivityDts must contain unique finite steps in (0, 0.1] not exceeding sampleInterval");
  }

  const results = {};
  const outputAudits = {};
  for (const protocolId of protocolIds) {
    const result = runCatNeuronExperiment(protocolId, { dt, sampleInterval, plasticity });
    const audit = auditCatNeuronExperimentResult(result);
    results[protocolId] = result;
    outputAudits[protocolId] = audit;
    if (!audit.valid) {
      throw new Error("Experiment output failed integrity audit: " + protocolId + " (" +
        audit.errors.map(item => item.code).join(", ") + ")");
    }
  }

  const baselineId = protocolIds.includes("baseline") ? "baseline" : protocolIds[0];
  const comparisons = {};
  for (const protocolId of protocolIds) {
    if (protocolId === baselineId) continue;
    comparisons[protocolId] = compareCatNeuronExperiments(
      results[baselineId], results[protocolId]
    );
  }

  const sensitivity = {};
  if (includeSensitivity) {
    for (const protocolId of protocolIds) {
      sensitivity[protocolId] = auditCatNeuronTimeStepSensitivity(protocolId, {
        referenceDt: dt,
        candidateDts: sensitivityDts,
        sampleInterval,
        plasticity
      });
    }
  }

  return {
    schema: "digicat-neuron-experiment-suite-1.0",
    configuration: {
      protocolIds: [...protocolIds],
      baselineProtocolId: baselineId,
      dt,
      sampleInterval,
      plasticityEnabled: plasticity,
      sensitivityIncluded: includeSensitivity,
      sensitivityDts: includeSensitivity ? [...sensitivityDts] : []
    },
    results,
    outputAudits,
    comparisons,
    sensitivity,
    summary: {
      protocolCount: protocolIds.length,
      validOutputCount: Object.values(outputAudits).filter(item => item.valid).length,
      comparisonCount: Object.keys(comparisons).length,
      sensitivityAuditCount: Object.keys(sensitivity).length
    },
    interpretation: {
      scope: "deterministic_software_experiment_quality_and_numerical_sensitivity",
      biologicalValidation: "not_performed",
      felineParameterCalibration: "not_available",
      statisticalSignificance: "not_tested",
      statement: "This suite checks internal output consistency and contrasts this implementation under declared inputs. It does not establish feline physiology, animal behavior, biological learning, consciousness, or numerical convergence."
    }
  };
}
