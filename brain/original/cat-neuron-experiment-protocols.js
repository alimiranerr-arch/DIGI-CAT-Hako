// DIGI-CAT Etap 27: reproducible in-silico protocols for the reduced neuron model.
// These protocols test software behavior only; they are not animal experiments
// and are not validated physiological protocols for Felis catus.

import { CatBiophysicalNeuronNetwork } from "./cat-biophysical-neurons.js";
import { auditCatNeuronNetwork } from "./cat-neuron-model-audit.js";
import { auditCatNeuronParameterRegister } from "./cat-neuron-parameter-register.js";

const GROUPS = Object.freeze(["eat", "play", "rest", "explore"]);
const SENSORY = Object.freeze(["visual", "sound", "touch", "smell", "balance"]);

const pulse = (start, end, drives = {}, sensory = {}) => Object.freeze({
  start, end,
  drives: Object.freeze({ ...drives }),
  sensory: Object.freeze({ ...sensory })
});

export const CAT_NEURON_EXPERIMENT_PROTOCOLS = Object.freeze({
  baseline: Object.freeze({
    id: "baseline",
    title: "Unforced baseline",
    duration: 0.5,
    description: "No external group or sensory drive; records the model's unforced numerical baseline.",
    stimuli: Object.freeze([])
  }),
  brief_play_drive: Object.freeze({
    id: "brief_play_drive",
    title: "Brief play-group drive",
    duration: 0.6,
    description: "Applies a short computational drive to the play group and observes the network response.",
    stimuli: Object.freeze([pulse(0.1, 0.2, { play: 0.65 })])
  }),
  repeated_play_drive: Object.freeze({
    id: "repeated_play_drive",
    title: "Repeated play-group drive",
    duration: 1.0,
    description: "Applies three separated computational drive pulses to the play group.",
    stimuli: Object.freeze([
      pulse(0.1, 0.18, { play: 0.55 }),
      pulse(0.4, 0.48, { play: 0.55 }),
      pulse(0.7, 0.78, { play: 0.55 })
    ])
  }),
  visual_sensory_drive: Object.freeze({
    id: "visual_sensory_drive",
    title: "Visual-channel drive",
    duration: 0.6,
    description: "Applies a short input to the model's visual sensory channel.",
    stimuli: Object.freeze([pulse(0.1, 0.22, {}, { visual: 0.8 })])
  })
});

function validateProtocol(protocol) {
  if (!protocol || typeof protocol.id !== "string" ||
      !Number.isFinite(protocol.duration) || protocol.duration <= 0 ||
      !Array.isArray(protocol.stimuli)) {
    throw new TypeError("protocol must have an id, positive finite duration, and stimuli array");
  }
  for (const [index, item] of protocol.stimuli.entries()) {
    if (!item || !Number.isFinite(item.start) || !Number.isFinite(item.end) ||
        item.start < 0 || item.end <= item.start || item.end > protocol.duration) {
      throw new RangeError("stimuli[" + index + "] has an invalid time interval");
    }
    for (const [group, value] of Object.entries(item.drives || {})) {
      if (!GROUPS.includes(group) || !Number.isFinite(value) || value < 0 || value > 1) {
        throw new RangeError("stimuli[" + index + "] has an invalid group drive");
      }
    }
    for (const [channel, value] of Object.entries(item.sensory || {})) {
      if (!SENSORY.includes(channel) || !Number.isFinite(value) || value < 0 || value > 1) {
        throw new RangeError("stimuli[" + index + "] has an invalid sensory drive");
      }
    }
  }
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function runCatNeuronExperiment(protocolId, options = {}) {
  const protocol = CAT_NEURON_EXPERIMENT_PROTOCOLS[protocolId];
  if (!protocol) throw new RangeError("unknown experiment protocol: " + protocolId);
  validateProtocol(protocol);

  const dt = options.dt ?? 0.01;
  const sampleInterval = options.sampleInterval ?? 0.05;
  if (!Number.isFinite(dt) || dt <= 0 || dt > 0.1) throw new RangeError("dt must be in (0, 0.1]");
  if (!Number.isFinite(sampleInterval) || sampleInterval < dt) throw new RangeError("sampleInterval must be finite and >= dt");

  const network = new CatBiophysicalNeuronNetwork({ plasticity: options.plasticity !== false });
  const trace = [];
  const steps = Math.ceil(protocol.duration / dt);
  let nextSample = 0;

  for (let index = 0; index < steps; index++) {
    const start = index * dt;
    const stepDt = Math.min(dt, protocol.duration - start);
    const midpoint = start + stepDt / 2;
    const active = protocol.stimuli.filter(item => midpoint >= item.start && midpoint < item.end);
    const drives = Object.fromEntries(GROUPS.map(group => [group, 0]));
    const sensory = Object.fromEntries(SENSORY.map(channel => [channel, 0]));
    for (const item of active) {
      for (const [group, value] of Object.entries(item.drives || {})) drives[group] = Math.min(1, drives[group] + value);
      for (const [channel, value] of Object.entries(item.sensory || {})) sensory[channel] = Math.min(1, sensory[channel] + value);
    }
    network.step(stepDt, { ...drives, sensory }, 0);

    if (network.time + 1e-9 >= nextSample || index === steps - 1) {
      const state = network.snapshot();
      trace.push({
        time: Number(network.time.toFixed(6)),
        totalSpikes: state.totalSpikes,
        meanSynapticWeight: state.meanSynapticWeight,
        queuedEvents: state.synapticTransmission.queuedEvents,
        groups: Object.fromEntries(GROUPS.map(group => [group, {
          meanVoltage: state.groups[group]?.meanVoltage ?? null,
          meanRate: state.groups[group]?.meanRate ?? null,
          spikeCount: state.groups[group]?.spikeCount ?? 0,
          drive: state.groups[group]?.drive ?? 0
        }]))
      });
      nextSample += sampleInterval;
    }
  }

  const finalState = network.snapshot();
  const networkAudit = auditCatNeuronNetwork(network);
  const parameterAudit = auditCatNeuronParameterRegister(network);
  const groupSummary = {};
  for (const group of GROUPS) {
    const rows = trace.map(row => row.groups[group]);
    groupSummary[group] = {
      finalMeanVoltage: rows.at(-1)?.meanVoltage ?? null,
      maximumObservedMeanRate: Math.max(0, ...rows.map(row => row.meanRate ?? 0)),
      totalObservedSpikes: rows.reduce((sum, row) => sum + row.spikeCount, 0)
    };
  }

  return {
    schema: "digicat-neuron-experiment-result-1.0",
    experiment: {
      protocolId: protocol.id,
      title: protocol.title,
      description: protocol.description,
      duration: protocol.duration,
      dt,
      sampleInterval,
      plasticityEnabled: network.plasticity,
      stimuli: protocol.stimuli.map(item => ({
        start: item.start, end: item.end,
        drives: { ...item.drives }, sensory: { ...item.sensory }
      }))
    },
    softwareModel: {
      neuronCount: finalState.totalNeurons,
      synapseCount: finalState.totalSynapses,
      cellTypes: finalState.cellTypes,
      implementation: "reduced HH-inspired conductance and synaptic proxy network",
      deterministicInitialization: true
    },
    measurements: {
      finalTime: finalState.time,
      totalSpikes: finalState.totalSpikes,
      meanSynapticWeightAtEnd: finalState.meanSynapticWeight,
      queuedEventsAtEnd: finalState.synapticTransmission.queuedEvents,
      groupSummary
    },
    trace,
    audits: {
      networkStructureValid: networkAudit.valid,
      parameterRegisterConsistent: parameterAudit.valid,
      networkErrors: networkAudit.errors,
      parameterErrors: parameterAudit.errors
    },
    evidenceStatus: {
      biologicalValidation: "not_performed",
      felineParameterCalibration: "not_available",
      experimentType: "software_simulation_only",
      interpretation: "Outputs describe this implementation under the specified inputs; they are not measured cat physiology, behavior, or neural recordings."
    }
  };
}
