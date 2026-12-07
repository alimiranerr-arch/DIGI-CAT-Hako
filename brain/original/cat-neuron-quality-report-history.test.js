import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";
import { analyzeCatNeuronQualityReportHistory, CAT_NEURON_QUALITY_HISTORY_SCHEMA } from "./cat-neuron-quality-report-history.js";

function snapshot(id, recordedAt, options = {}) {
  const suite = runCatNeuronExperimentSuite({
    protocolIds: ["baseline"],
    includeSensitivity: false,
    ...options
  });
  return { id, recordedAt, suite, report: createCatNeuronExperimentQualityReport(suite) };
}

test("audited reports with matching configuration produce chronological count deltas", () => {
  const history = {
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [
      snapshot("first", "2026-12-01T10:00:00.000Z"),
      snapshot("second", "2026-12-02T10:00:00.000Z")
    ]
  };
  const report = analyzeCatNeuronQualityReportHistory(history);
  assert.equal(report.valid, true);
  assert.equal(report.summary.comparableCount, 1);
  assert.equal(report.comparisons[0].comparable, true);
  assert.equal(report.comparisons[0].deltas.integrityPassCount, 0);
  assert.equal(report.biologicalValidation, "not_performed");
});

test("different suite configurations are not compared", () => {
  const history = {
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [
      snapshot("first", "2026-12-01T10:00:00.000Z"),
      snapshot("second", "2026-12-02T10:00:00.000Z", { dt: 0.02 })
    ]
  };
  const report = analyzeCatNeuronQualityReportHistory(history);
  assert.equal(report.summary.incompatibleCount, 1);
  assert.equal(report.comparisons[0].comparable, false);
  assert.equal(report.comparisons[0].deltas, null);
});

test("tampered stored quality report blocks history analysis", () => {
  const first = snapshot("first", "2026-12-01T10:00:00.000Z");
  const second = snapshot("second", "2026-12-02T10:00:00.000Z");
  second.report.summary.reproducedCount += 1;
  const report = analyzeCatNeuronQualityReportHistory({
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [first, second]
  });
  assert.equal(report.valid, false);
  assert.equal(report.blocked, true);
  assert.equal(report.errors[0].code, "snapshot_quality_report_failed");
});

test("invalid timestamps and duplicate snapshot IDs are rejected", () => {
  const first = snapshot("same", "2026-12-01T10:00:00.000Z");
  const duplicate = snapshot("same", "2026-12-02T10:00:00.000Z");
  const duplicateReport = analyzeCatNeuronQualityReportHistory({
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [first, duplicate]
  });
  assert.equal(duplicateReport.errors[0].code, "invalid_snapshot_metadata");

  const badTime = snapshot("later", "2026-12-02T10:00:00Z");
  const timestampReport = analyzeCatNeuronQualityReportHistory({
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [first, badTime]
  });
  assert.equal(timestampReport.errors[0].code, "invalid_snapshot_timestamp");
});

test("history analysis does not mutate source snapshots", () => {
  const history = {
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [
      snapshot("first", "2026-12-01T10:00:00.000Z"),
      snapshot("second", "2026-12-02T10:00:00.000Z")
    ]
  };
  const before = JSON.stringify(history);
  analyzeCatNeuronQualityReportHistory(history);
  assert.equal(JSON.stringify(history), before);
});
