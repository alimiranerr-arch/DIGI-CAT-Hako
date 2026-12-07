import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { compareCatNeuronExperiments } from "./cat-neuron-experiment-comparison.js";

function pair(options = {}) {
  return [
    runCatNeuronExperiment("baseline", options),
    runCatNeuronExperiment("brief_play_drive", options)
  ];
}

test("compares audited protocols over their shared sampled window", () => {
  const [reference, candidate] = pair({ dt: 0.01, sampleInterval: 0.05 });
  const result = compareCatNeuronExperiments(reference, candidate);
  assert.equal(result.schema, "digicat-neuron-experiment-comparison-1.0");
  assert.equal(result.comparison.referenceProtocolId, "baseline");
  assert.equal(result.comparison.candidateProtocolId, "brief_play_drive");
  assert.ok(result.comparison.matchedSampleCount >= 2);
  assert.ok(result.comparison.commonWindowEnd <= reference.experiment.duration);
  assert.ok(result.comparison.commonWindowEnd <= candidate.experiment.duration);
  assert.deepEqual(Object.keys(result.differences.groups).sort(), ["eat", "explore", "play", "rest"]);
  assert.equal(result.interpretation.statisticalSignificance, "not_tested");
  assert.equal(result.interpretation.biologicalValidation, "not_performed");
});

test("comparison direction is candidate minus reference", () => {
  const [reference, candidate] = pair();
  const result = compareCatNeuronExperiments(reference, candidate);
  const finalReference = reference.trace.find(row => row.time === result.comparison.commonWindowEnd);
  const finalCandidate = candidate.trace.find(row => row.time === result.comparison.commonWindowEnd);
  assert.equal(
    result.differences.totalSpikesAtCommonWindowEnd,
    finalCandidate.totalSpikes - finalReference.totalSpikes
  );
});

test("rejects mismatched simulator configurations", () => {
  const reference = runCatNeuronExperiment("baseline", { plasticity: true });
  const candidate = runCatNeuronExperiment("brief_play_drive", { plasticity: false });
  assert.throws(() => compareCatNeuronExperiments(reference, candidate), /share dt/);
});

test("rejects unaudited or biologically mislabelled results", () => {
  const [reference, candidate] = pair();
  const invalid = structuredClone(candidate);
  invalid.audits.networkStructureValid = false;
  assert.throws(() => compareCatNeuronExperiments(reference, invalid), /did not pass its model audits/);
  const mislabeled = structuredClone(candidate);
  mislabeled.evidenceStatus.biologicalValidation = "validated";
  assert.throws(() => compareCatNeuronExperiments(reference, mislabeled), /not marked as an unvalidated software simulation/);
});

test("rejects malformed traces and insufficient common timestamps", () => {
  const [reference, candidate] = pair();
  const malformed = structuredClone(candidate);
  malformed.trace[0].time = -1;
  assert.throws(() => compareCatNeuronExperiments(reference, malformed), /invalid or unordered/);
  const noOverlap = structuredClone(candidate);
  noOverlap.trace = noOverlap.trace.map(row => ({ ...row, time: row.time + 10 }));
  assert.throws(() => compareCatNeuronExperiments(reference, noOverlap), /at least two matching timestamps/);
});
