// DIGI-CAT Etap 29: numerical time-step sensitivity audit.
// Re-runs one software protocol at several integration step sizes.
// This is a numerical robustness diagnostic, not biological validation.

import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";

const GROUPS = Object.freeze(["eat", "play", "rest", "explore"]);
const RESULT_SCHEMA = "digicat-neuron-experiment-result-1.0";

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateResult(result, label) {
  if (!result || result.schema !== RESULT_SCHEMA ||
      !result.experiment || !result.measurements ||
      !result.softwareModel || !result.audits || !result.evidenceStatus) {
    throw new TypeError(label + " is not a complete neuron experiment result");
  }
  if (result.evidenceStatus.experimentType !== "software_simulation_only" ||
      result.evidenceStatus.biologicalValidation !== "not_performed") {
    throw new TypeError(label + " must remain labelled as an unvalidated software simulation");
  }
  if (result.audits.networkStructureValid !== true ||
      result.audits.parameterRegisterConsistent !== true) {
    throw new RangeError(label + " failed a model audit");
  }
  if (!finite(result.measurements.totalSpikes) ||
      !finite(result.measurements.meanSynapticWeightAtEnd) ||
      !result.measurements.groupSummary) {
    throw new TypeError(label + " contains invalid summary measurements");
  }
  for (const group of GROUPS) {
    const summary = result.measurements.groupSummary[group];
    if (!summary || !finite(summary.finalMeanVoltage) ||
        !finite(summary.maximumObservedMeanRate) ||
        !finite(summary.totalObservedSpikes)) {
      throw new TypeError(label + " is missing valid " + group + " summary values");
    }
  }
}

function metric(reference, candidate) {
  const delta = candidate - reference;
  return {
    reference,
    candidate,
    absoluteDelta: Number(Math.abs(delta).toFixed(9)),
    signedDelta: Number(delta.toFixed(9)),
    relativeDeltaPercent: Number((
      Math.abs(delta) / Math.max(Math.abs(reference), 1e-9) * 100
    ).toFixed(6))
  };
}

function summarize(result) {
  const summary = {
    totalSpikes: result.measurements.totalSpikes,
    meanSynapticWeightAtEnd: result.measurements.meanSynapticWeightAtEnd,
    groups: {}
  };
  for (const group of GROUPS) {
    const value = result.measurements.groupSummary[group];
    summary.groups[group] = {
      finalMeanVoltage: value.finalMeanVoltage,
      maximumObservedMeanRate: value.maximumObservedMeanRate,
      totalObservedSpikes: value.totalObservedSpikes
    };
  }
  return summary;
}

export function auditCatNeuronTimeStepSensitivity(protocolId, options = {}) {
  if (typeof protocolId !== "string" || !protocolId) {
    throw new TypeError("protocolId must be a non-empty string");
  }
  const referenceDt = options.referenceDt ?? 0.01;
  const candidateDts = options.candidateDts ?? [0.02, 0.01, 0.005];
  const sampleInterval = options.sampleInterval ?? 0.05;
  const plasticity = options.plasticity !== false;

  if (!finite(referenceDt) || referenceDt <= 0 || referenceDt > 0.1) {
    throw new RangeError("referenceDt must be in (0, 0.1]");
  }
  if (!finite(sampleInterval) || sampleInterval < referenceDt) {
    throw new RangeError("sampleInterval must be finite and >= referenceDt");
  }
  if (!Array.isArray(candidateDts) || candidateDts.length === 0) {
    throw new TypeError("candidateDts must be a non-empty array");
  }
  const seen = new Set();
  for (const [index, dt] of candidateDts.entries()) {
    if (!finite(dt) || dt <= 0 || dt > 0.1) {
      throw new RangeError("candidateDts[" + index + "] must be in (0, 0.1]");
    }
    if (dt > sampleInterval) {
      throw new RangeError("sampleInterval must be >= every candidate dt");
    }
    if (seen.has(dt)) throw new RangeError("candidateDts must not contain duplicates");
    seen.add(dt);
  }

  const reference = runCatNeuronExperiment(protocolId, {
    dt: referenceDt, sampleInterval, plasticity
  });
  validateResult(reference, "reference run");
  const referenceSummary = summarize(reference);
  const runs = candidateDts.map(dt => {
    const result = runCatNeuronExperiment(protocolId, { dt, sampleInterval, plasticity });
    validateResult(result, "candidate run at dt " + dt);
    if (result.experiment.protocolId !== reference.experiment.protocolId ||
        result.softwareModel.neuronCount !== reference.softwareModel.neuronCount ||
        result.softwareModel.synapseCount !== reference.softwareModel.synapseCount ||
        result.experiment.plasticityEnabled !== reference.experiment.plasticityEnabled) {
      throw new RangeError("time-step runs must use the same protocol, network size, and plasticity setting");
    }
    const candidateSummary = summarize(result);
    const differences = {
      totalSpikes: metric(referenceSummary.totalSpikes, candidateSummary.totalSpikes),
      meanSynapticWeightAtEnd: metric(
        referenceSummary.meanSynapticWeightAtEnd,
        candidateSummary.meanSynapticWeightAtEnd
      ),
      groups: {}
    };
    for (const group of GROUPS) {
      differences.groups[group] = {
        finalMeanVoltage: metric(
          referenceSummary.groups[group].finalMeanVoltage,
          candidateSummary.groups[group].finalMeanVoltage
        ),
        maximumObservedMeanRate: metric(
          referenceSummary.groups[group].maximumObservedMeanRate,
          candidateSummary.groups[group].maximumObservedMeanRate
        ),
        totalObservedSpikes: metric(
          referenceSummary.groups[group].totalObservedSpikes,
          candidateSummary.groups[group].totalObservedSpikes
        )
      };
    }
    return {
      dt,
      finalTime: result.measurements.finalTime,
      traceSampleCount: result.trace.length,
      summary: candidateSummary,
      differencesFromReference: differences
    };
  });

  return {
    schema: "digicat-neuron-timestep-sensitivity-1.0",
    experiment: {
      protocolId,
      referenceDt,
      candidateDts: [...candidateDts],
      sampleInterval,
      plasticityEnabled: plasticity,
      networkSize: {
        neurons: reference.softwareModel.neuronCount,
        synapses: reference.softwareModel.synapseCount
      }
    },
    reference: {
      dt: referenceDt,
      finalTime: reference.measurements.finalTime,
      traceSampleCount: reference.trace.length,
      summary: referenceSummary
    },
    runs,
    interpretation: {
      scope: "numerical_time_step_sensitivity_only",
      convergenceClaim: "not_assessed",
      statisticalSignificance: "not_tested",
      biologicalValidation: "not_performed",
      statement: "Differences describe this deterministic software implementation under different integration step sizes. They do not establish numerical convergence, biological accuracy, feline physiology, behavior, or consciousness."
    }
  };
}
