import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";
import { analyzeCatNeuronQualityReportHistory, CAT_NEURON_QUALITY_HISTORY_SCHEMA } from "./cat-neuron-quality-report-history.js";
import { auditCatNeuronQualityReportHistory } from "./cat-neuron-quality-report-history-audit.js";

function makeHistory() {
  function snapshot(id, recordedAt) {
    const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
    return { id, recordedAt, suite, report: createCatNeuronExperimentQualityReport(suite) };
  }
  return {
    schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
    snapshots: [
      snapshot("first", "2026-12-01T10:00:00.000Z"),
      snapshot("second", "2026-12-02T10:00:00.000Z")
    ]
  };
}

test("fresh chronological history analysis passes integrity audit", () => {
  const history = makeHistory();
  const analysis = analyzeCatNeuronQualityReportHistory(history);
  const audit = auditCatNeuronQualityReportHistory(history, analysis);
  assert.equal(audit.valid, true);
  assert.equal(audit.summary.errorCount, 0);
  assert.equal(audit.biologicalValidation, "not_performed");
});

test("tampered comparison delta is detected", () => {
  const history = makeHistory();
  const analysis = analyzeCatNeuronQualityReportHistory(history);
  analysis.comparisons[0].deltas.reproducedCount += 1;
  const audit = auditCatNeuronQualityReportHistory(history, analysis);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "history_analysis_content_mismatch"));
});

test("tampered summary and evidence labels are rejected", () => {
  const history = makeHistory();
  const analysis = analyzeCatNeuronQualityReportHistory(history);
  analysis.summary.comparableCount = 42;
  analysis.biologicalValidation = "validated";
  analysis.evidenceStatus = "biologically_validated";
  const audit = auditCatNeuronQualityReportHistory(history, analysis);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "history_analysis_content_mismatch"));
  assert.ok(audit.errors.some(item => item.code === "biological_validation_label_mismatch"));
  assert.ok(audit.errors.some(item => item.code === "evidence_label_mismatch"));
});

test("unsupported history and analysis schemas are rejected", () => {
  const audit = auditCatNeuronQualityReportHistory({}, { schema: "wrong" });
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "unsupported_history_schema"));
  assert.ok(audit.errors.some(item => item.code === "unsupported_analysis_schema"));
});

test("audit leaves source history and analysis unchanged", () => {
  const history = makeHistory();
  const analysis = analyzeCatNeuronQualityReportHistory(history);
  const historyBefore = JSON.stringify(history);
  const analysisBefore = JSON.stringify(analysis);
  auditCatNeuronQualityReportHistory(history, analysis);
  assert.equal(JSON.stringify(history), historyBefore);
  assert.equal(JSON.stringify(analysis), analysisBefore);
});

test("blocked history result can be audited without inventing a successful comparison", () => {
  const history = { schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA, snapshots: [] };
  const analysis = analyzeCatNeuronQualityReportHistory(history);
  const audit = auditCatNeuronQualityReportHistory(history, analysis);
  assert.equal(analysis.valid, false);
  assert.equal(audit.valid, true);
});
