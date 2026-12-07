import test from "node:test";
import assert from "node:assert/strict";
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";
import { auditCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report-audit.js";

function fixture() {
  const suite = runCatNeuronExperimentSuite({ protocolIds: ["baseline"], includeSensitivity: false });
  return { suite, report: createCatNeuronExperimentQualityReport(suite) };
}

test("freshly generated quality report passes its integrity audit", () => {
  const { suite, report } = fixture();
  const audit = auditCatNeuronExperimentQualityReport(suite, report);
  assert.equal(audit.valid, true);
  assert.equal(audit.summary.errorCount, 0);
  assert.equal(audit.biologicalValidation, "not_performed");
});

test("tampered report summary is detected", () => {
  const { suite, report } = fixture();
  report.summary.reproducedCount += 1;
  const audit = auditCatNeuronExperimentQualityReport(suite, report);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "quality_report_content_mismatch"));
});

test("unsupported report and suite schemas are rejected", () => {
  const reportAudit = auditCatNeuronExperimentQualityReport({}, { schema: "wrong" });
  assert.equal(reportAudit.valid, false);
  assert.ok(reportAudit.errors.some(item => item.code === "unsupported_report_schema"));
  assert.ok(reportAudit.errors.some(item => item.code === "unsupported_suite_schema"));
});

test("biological score and evidence label tampering are rejected", () => {
  const { suite, report } = fixture();
  report.biologicalReliabilityScore = 99;
  report.evidenceStatus = "biologically_validated";
  const audit = auditCatNeuronExperimentQualityReport(suite, report);
  assert.equal(audit.valid, false);
  assert.ok(audit.errors.some(item => item.code === "biological_score_must_be_null"));
  assert.ok(audit.errors.some(item => item.code === "evidence_label_mismatch"));
});

test("audit leaves suite and report unchanged", () => {
  const { suite, report } = fixture();
  const suiteBefore = JSON.stringify(suite);
  const reportBefore = JSON.stringify(report);
  auditCatNeuronExperimentQualityReport(suite, report);
  assert.equal(JSON.stringify(suite), suiteBefore);
  assert.equal(JSON.stringify(report), reportBefore);
});
