import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { analyzeCatNeuronSuiteHistory, CAT_NEURON_SUITE_HISTORY_SCHEMA } from "./cat-neuron-suite-history-analysis.js";

function makeHistory(count = 2) {
  return {
    schema: CAT_NEURON_SUITE_HISTORY_SCHEMA,
    snapshots: Array.from({ length: count }, (_, index) => ({
      id: "snapshot-" + (index + 1),
      recordedAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
      suite: runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false })
    }))
  };
}

test("chronological identical snapshots are reported as identical", () => {
  const report = analyzeCatNeuronSuiteHistory(makeHistory(3));
  assert.equal(report.valid, true);
  assert.equal(report.blocked, false);
  assert.equal(report.summary.snapshotCount, 3);
  assert.equal(report.summary.adjacentComparisonCount, 2);
  assert.equal(report.summary.identicalCount, 2);
  assert.equal(report.summary.changedCount, 0);
  assert.equal(report.biologicalValidation, "not_performed");
});

test("non-increasing timestamps are rejected", () => {
  const history = makeHistory(2);
  history.snapshots[1].recordedAt = history.snapshots[0].recordedAt;
  const report = analyzeCatNeuronSuiteHistory(history);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "non_chronological_snapshots"));
});

test("non-canonical or invalid timestamps are rejected", () => {
  const history = makeHistory(2);
  history.snapshots[0].recordedAt = "yesterday";
  const report = analyzeCatNeuronSuiteHistory(history);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "invalid_snapshot_timestamp"));
});

test("duplicate snapshot IDs are rejected", () => {
  const history = makeHistory(2);
  history.snapshots[1].id = history.snapshots[0].id;
  const report = analyzeCatNeuronSuiteHistory(history);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "invalid_snapshot_metadata"));
});

test("invalid suite snapshot blocks the history", () => {
  const history = makeHistory(2);
  delete history.snapshots[1].suite.results.baseline;
  const report = analyzeCatNeuronSuiteHistory(history);
  assert.equal(report.blocked, true);
  assert.ok(report.errors.some(item => item.code === "snapshot_integrity_failed"));
});

test("different suite configurations are reported as a blocked adjacent comparison", () => {
  const history = makeHistory(2);
  history.snapshots[1].suite = runCatNeuronExperimentSuite({
    protocolIds: ["baseline"], dt: 0.005, includeSensitivity: false
  });
  const report = analyzeCatNeuronSuiteHistory(history);
  assert.equal(report.valid, false);
  assert.equal(report.blocked, false);
  assert.equal(report.summary.blockedCount, 1);
  assert.equal(report.comparisons[0].report.errors[0].code, "suite_configuration_mismatch");
});

test("source snapshots are not modified", () => {
  const history = makeHistory(2);
  const before = JSON.stringify(history);
  analyzeCatNeuronSuiteHistory(history);
  assert.equal(JSON.stringify(history), before);
});

test("too few snapshots and unsupported schema are rejected", () => {
  assert.equal(analyzeCatNeuronSuiteHistory({ schema: CAT_NEURON_SUITE_HISTORY_SCHEMA, snapshots: [] }).blocked, true);
  assert.equal(analyzeCatNeuronSuiteHistory({ schema: "wrong", snapshots: [] }).blocked, true);
});
