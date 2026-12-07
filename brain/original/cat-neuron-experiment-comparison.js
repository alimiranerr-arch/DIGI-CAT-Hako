// DIGI-CAT Etap 28: compare two deterministic in-silico protocol runs.
// This reports implementation-level differences over their shared observation window.
// It does not perform biological inference or estimate population-level uncertainty.

const GROUPS = Object.freeze(["eat", "play", "rest", "explore"]);
const RESULT_SCHEMA = "digicat-neuron-experiment-result-1.0";

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateResult(result, label) {
  if (!result || result.schema !== RESULT_SCHEMA) {
    throw new TypeError(label + " must use " + RESULT_SCHEMA);
  }
  if (!result.experiment || !result.measurements || !Array.isArray(result.trace) ||
      !result.softwareModel || !result.evidenceStatus || !result.audits) {
    throw new TypeError(label + " is missing required experiment fields");
  }
  if (result.evidenceStatus.experimentType !== "software_simulation_only" ||
      result.evidenceStatus.biologicalValidation !== "not_performed") {
    throw new TypeError(label + " is not marked as an unvalidated software simulation");
  }
  if (result.audits.networkStructureValid !== true ||
      result.audits.parameterRegisterConsistent !== true) {
    throw new RangeError(label + " did not pass its model audits");
  }
  if (!finite(result.experiment.dt) || !finite(result.experiment.sampleInterval) ||
      !finite(result.softwareModel.neuronCount) ||
      !finite(result.softwareModel.synapseCount)) {
    throw new TypeError(label + " has invalid comparison metadata");
  }
  let previous = -Infinity;
  for (const [index, row] of result.trace.entries()) {
    if (!row || !finite(row.time) || row.time < 0 || row.time <= previous ||
        !finite(row.totalSpikes) || !row.groups) {
      throw new TypeError(label + ".trace[" + index + "] is invalid or unordered");
    }
    for (const group of GROUPS) {
      const item = row.groups[group];
      if (!item || !finite(item.meanVoltage) || !finite(item.meanRate) ||
          !finite(item.spikeCount)) {
        throw new TypeError(label + ".trace[" + index + "] is missing valid " + group + " data");
      }
    }
    previous = row.time;
  }
  if (result.trace.length < 2) throw new RangeError(label + " needs at least two trace samples");
}

function closeEnough(a, b, tolerance = 1e-8) {
  return Math.abs(a - b) <= tolerance;
}

export function compareCatNeuronExperiments(reference, candidate) {
  validateResult(reference, "reference");
  validateResult(candidate, "candidate");

  const a = reference.experiment;
  const b = candidate.experiment;
  const sameConfiguration =
    closeEnough(a.dt, b.dt) &&
    closeEnough(a.sampleInterval, b.sampleInterval) &&
    reference.softwareModel.neuronCount === candidate.softwareModel.neuronCount &&
    reference.softwareModel.synapseCount === candidate.softwareModel.synapseCount &&
    a.plasticityEnabled === b.plasticityEnabled;
  if (!sameConfiguration) {
    throw new RangeError("experiments must share dt, sample interval, network size, and plasticity setting");
  }

  const candidateByTime = new Map(candidate.trace.map(row => [row.time.toFixed(6), row]));
  const paired = reference.trace
    .map(row => ({ reference: row, candidate: candidateByTime.get(row.time.toFixed(6)) }))
    .filter(pair => pair.candidate);
  if (paired.length < 2) {
    throw new RangeError("experiments need at least two matching timestamps");
  }

  const last = paired[paired.length - 1];
  const groupDifferences = {};
  for (const group of GROUPS) {
    const refRows = paired.map(pair => pair.reference.groups[group]);
    const candRows = paired.map(pair => pair.candidate.groups[group]);
    groupDifferences[group] = {
      finalMeanVoltageDelta: Number((candRows.at(-1).meanVoltage - refRows.at(-1).meanVoltage).toFixed(6)),
      maximumObservedMeanRateDelta: Number((
        Math.max(...candRows.map(row => row.meanRate)) -
        Math.max(...refRows.map(row => row.meanRate))
      ).toFixed(6)),
      sampledSpikeCountDelta: candRows.reduce((sum, row) => sum + row.spikeCount, 0) -
        refRows.reduce((sum, row) => sum + row.spikeCount, 0)
    };
  }

  const traceDifferences = paired.map(pair => ({
    time: pair.reference.time,
    totalSpikesDelta: pair.candidate.totalSpikes - pair.reference.totalSpikes,
    groups: Object.fromEntries(GROUPS.map(group => [group, {
      meanVoltageDelta: Number((
        pair.candidate.groups[group].meanVoltage - pair.reference.groups[group].meanVoltage
      ).toFixed(6)),
      meanRateDelta: Number((
        pair.candidate.groups[group].meanRate - pair.reference.groups[group].meanRate
      ).toFixed(6))
    }]))
  }));

  return {
    schema: "digicat-neuron-experiment-comparison-1.0",
    comparison: {
      referenceProtocolId: a.protocolId,
      candidateProtocolId: b.protocolId,
      direction: "candidate_minus_reference",
      matchedSampleCount: paired.length,
      commonWindowStart: paired[0].reference.time,
      commonWindowEnd: last.reference.time,
      dt: a.dt,
      sampleInterval: a.sampleInterval,
      plasticityEnabled: a.plasticityEnabled
    },
    differences: {
      totalSpikesAtCommonWindowEnd: last.candidate.totalSpikes - last.reference.totalSpikes,
      meanSynapticWeightAtCommonWindowEnd: Number((
        last.candidate.meanSynapticWeight - last.reference.meanSynapticWeight
      ).toFixed(8)),
      groups: groupDifferences
    },
    traceDifferences,
    interpretation: {
      scope: "deterministic_software_model_contrast",
      statisticalSignificance: "not_tested",
      biologicalValidation: "not_performed",
      statement: "Differences describe these two model runs over their shared sampled time window only. They are not biological effect estimates, feline neural measurements, or evidence of behavior or consciousness."
    }
  };
}
