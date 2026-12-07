// DIGI-CAT Etap 30: integrity audit for recorded neuron experiment outputs.
// Checks numerical and structural invariants only; it cannot validate biology.

const GROUPS = Object.freeze(["eat", "play", "rest", "explore"]);
const SCHEMA = "digicat-neuron-experiment-result-1.0";

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function auditCatNeuronExperimentResult(result) {
  const errors = [];
  const warnings = [];
  const add = (code, message) => errors.push({ code, message });

  if (!result || result.schema !== SCHEMA) {
    return {
      schema: "digicat-neuron-experiment-result-audit-1.0",
      valid: false,
      errors: [{ code: "unsupported_schema", message: "Result must use " + SCHEMA }],
      warnings,
      evidenceStatus: "software_output_integrity_only"
    };
  }

  const experiment = result.experiment;
  const measurements = result.measurements;
  if (!experiment || !measurements || !Array.isArray(result.trace) ||
      !result.softwareModel || !result.audits || !result.evidenceStatus) {
    add("missing_required_fields", "Experiment result is missing required sections");
  }
  if (result.evidenceStatus?.experimentType !== "software_simulation_only" ||
      result.evidenceStatus?.biologicalValidation !== "not_performed") {
    add("evidence_label_mismatch", "Result must retain software-only and unvalidated evidence labels");
  }
  if (result.audits?.networkStructureValid !== true ||
      result.audits?.parameterRegisterConsistent !== true) {
    add("model_audit_failed", "The source experiment did not pass both model audits");
  }
  if (!finite(experiment?.duration) || experiment.duration <= 0 ||
      !finite(experiment?.dt) || experiment.dt <= 0 ||
      !finite(experiment?.sampleInterval) || experiment.sampleInterval < experiment.dt) {
    add("invalid_experiment_timing", "Experiment duration, dt, or sample interval is invalid");
  }
  if (!finite(measurements?.totalSpikes) || !Number.isInteger(measurements.totalSpikes) ||
      measurements.totalSpikes < 0) {
    add("invalid_total_spikes", "measurements.totalSpikes must be a non-negative integer");
  }
  if (!finite(measurements?.finalTime) || measurements.finalTime < 0 ||
      measurements.finalTime > (experiment?.duration ?? -1) + 1e-6) {
    add("invalid_final_time", "Final time must be finite and within the protocol duration");
  }
  if (!finite(measurements?.meanSynapticWeightAtEnd) ||
      measurements.meanSynapticWeightAtEnd < 0 || measurements.meanSynapticWeightAtEnd > 0.4) {
    add("invalid_final_synaptic_weight", "Final mean synaptic weight is outside the simulator's [0, 0.4] clamp");
  }
  if (!Array.isArray(result.trace) || result.trace.length < 2) {
    add("insufficient_trace", "At least two trace samples are required");
  }

  let previousTime = -Infinity;
  let previousTotalSpikes = -1;
  const groupSpikeSums = Object.fromEntries(GROUPS.map(group => [group, 0]));
  const groupMaxRates = Object.fromEntries(GROUPS.map(group => [group, 0]));
  for (const [index, row] of (Array.isArray(result.trace) ? result.trace : []).entries()) {
    const prefix = "trace[" + index + "]";
    if (!row || !finite(row.time) || row.time < 0 ||
        row.time <= previousTime || row.time > (experiment?.duration ?? -1) + 1e-6) {
      add("invalid_trace_time", prefix + ".time must be finite, increasing, and within the protocol");
      continue;
    }
    if (!finite(row.totalSpikes) || !Number.isInteger(row.totalSpikes) ||
        row.totalSpikes < previousTotalSpikes) {
      add("non_monotonic_spike_counter", prefix + ".totalSpikes must be a non-negative cumulative integer");
    } else {
      previousTotalSpikes = row.totalSpikes;
    }
    if (!finite(row.meanSynapticWeight) || row.meanSynapticWeight < 0 || row.meanSynapticWeight > 0.4) {
      add("invalid_trace_synaptic_weight", prefix + ".meanSynapticWeight is outside [0, 0.4]");
    }
    if (!Number.isInteger(row.queuedEvents) || row.queuedEvents < 0) {
      add("invalid_queued_events", prefix + ".queuedEvents must be a non-negative integer");
    }
    for (const group of GROUPS) {
      const value = row.groups?.[group];
      if (!value || !finite(value.meanVoltage) || value.meanVoltage < -150 || value.meanVoltage > 100) {
        add("invalid_group_voltage", prefix + "." + group + ".meanVoltage is non-finite or outside broad numerical guardrails");
      }
      if (!finite(value?.meanRate) || value.meanRate < 0) {
        add("invalid_group_rate", prefix + "." + group + ".meanRate must be finite and non-negative");
      } else {
        groupMaxRates[group] = Math.max(groupMaxRates[group], value.meanRate);
      }
      if (!Number.isInteger(value?.spikeCount) || value.spikeCount < 0) {
        add("invalid_group_spikes", prefix + "." + group + ".spikeCount must be a non-negative integer");
      } else {
        groupSpikeSums[group] += value.spikeCount;
      }
      if (!finite(value?.drive) || value.drive < 0 || value.drive > 1) {
        add("invalid_group_drive", prefix + "." + group + ".drive must be within [0, 1]");
      }
    }
    previousTime = row.time;
  }

  const last = result.trace?.at(-1);
  if (last && finite(last.time) && finite(measurements?.finalTime) &&
      Math.abs(last.time - measurements.finalTime) > 1e-6) {
    add("final_time_mismatch", "Last trace timestamp does not match measurements.finalTime");
  }
  if (last && finite(last.totalSpikes) && finite(measurements?.totalSpikes) &&
      last.totalSpikes !== measurements.totalSpikes) {
    add("final_spike_count_mismatch", "Last cumulative trace spike count does not match totalSpikes");
  }

  for (const group of GROUPS) {
    const summary = measurements?.groupSummary?.[group];
    if (!summary) {
      add("missing_group_summary", "Missing summary for " + group);
      continue;
    }
    const lastValue = last?.groups?.[group];
    if (!finite(summary.finalMeanVoltage) || !finite(lastValue?.meanVoltage) ||
        Math.abs(summary.finalMeanVoltage - lastValue.meanVoltage) > 1e-6) {
      add("group_final_voltage_mismatch", group + " final voltage summary differs from final trace");
    }
    if (!finite(summary.maximumObservedMeanRate) ||
        Math.abs(summary.maximumObservedMeanRate - groupMaxRates[group]) > 1e-6) {
      add("group_max_rate_mismatch", group + " maximum rate summary differs from trace");
    }
    if (!finite(summary.totalObservedSpikes) ||
        summary.totalObservedSpikes !== groupSpikeSums[group]) {
      add("group_spike_sum_mismatch", group + " observed spike summary differs from trace sum");
    }
  }

  if (result.trace?.length && result.trace.length < 3) {
    warnings.push("Trace has only two samples; temporal inspection is limited.");
  }

  return {
    schema: "digicat-neuron-experiment-result-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      traceSamples: Array.isArray(result.trace) ? result.trace.length : 0,
      checkedGroups: [...GROUPS],
      errorCount: errors.length,
      warningCount: warnings.length
    },
    evidenceStatus: "software_output_integrity_only",
    biologicalValidation: "not_performed",
    note: "A passing audit checks internal numerical consistency and declared software bounds only. It does not establish feline physiological accuracy."
  };
}
