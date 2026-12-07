// DIGI-CAT Etap 40: chronological history for audited software quality reports.
// Comparisons are permitted only when the source suite configuration is identical.
// This is software QA history, not a biological trend or improvement measure.

import { auditCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report-audit.js";

const INPUT_SCHEMA = "digicat-neuron-quality-history-input-1.0";
const OUTPUT_SCHEMA = "digicat-neuron-quality-history-analysis-1.0";
const SUITE_SCHEMA = "digicat-neuron-experiment-suite-1.0";
const REPORT_SCHEMA = "digicat-neuron-experiment-quality-report-1.0";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function sameConfiguration(a, b) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function blocked(code, message, checkedCount = 0) {
  return {
    schema: OUTPUT_SCHEMA,
    valid: false,
    blocked: true,
    comparisons: [],
    summary: { snapshotCount: checkedCount, adjacentComparisonCount: 0, comparableCount: 0, incompatibleCount: 0, blockedCount: 0 },
    errors: [{ code, message }],
    evidenceStatus: "chronological_software_quality_report_history_only",
    biologicalValidation: "not_performed",
    statement: "History analysis was blocked. No biological or behavioral trend is inferred."
  };
}

function qualityMetrics(report) {
  return {
    valid: report.valid,
    protocolCount: report.summary.protocolCount,
    integrityPassCount: report.summary.integrityPassCount,
    reproducedCount: report.summary.reproducedCount,
    mismatchCount: report.summary.mismatchCount,
    blockedCount: report.summary.blockedCount,
    sensitivityAvailableCount: report.summary.sensitivityAvailableCount
  };
}

export function analyzeCatNeuronQualityReportHistory(history) {
  if (!history || history.schema !== INPUT_SCHEMA || !Array.isArray(history.snapshots) ||
      history.snapshots.length < 2) {
    return blocked("invalid_history_input", "Provide at least two snapshots using " + INPUT_SCHEMA + ".");
  }

  const ids = new Set();
  let previousTime = -Infinity;
  for (let index = 0; index < history.snapshots.length; index++) {
    const snapshot = history.snapshots[index];
    if (!snapshot || typeof snapshot.id !== "string" || !snapshot.id.trim() ||
        ids.has(snapshot.id) || typeof snapshot.recordedAt !== "string") {
      return blocked("invalid_snapshot_metadata", "Every snapshot needs a unique non-empty ID and caller-supplied ISO timestamp.", index);
    }
    ids.add(snapshot.id);
    const parsedTime = Date.parse(snapshot.recordedAt);
    if (!Number.isFinite(parsedTime) || new Date(parsedTime).toISOString() !== snapshot.recordedAt) {
      return blocked("invalid_snapshot_timestamp", "Timestamps must be canonical ISO 8601 UTC strings.", index);
    }
    if (parsedTime <= previousTime) {
      return blocked("non_chronological_snapshots", "Snapshots must be supplied in strictly increasing timestamp order.", index);
    }
    previousTime = parsedTime;
    if (!snapshot.suite || snapshot.suite.schema !== SUITE_SCHEMA ||
        !snapshot.report || snapshot.report.schema !== REPORT_SCHEMA) {
      return blocked("invalid_snapshot_artifacts", "Every snapshot must include a supported source suite and quality report.", index);
    }
    const audit = auditCatNeuronExperimentQualityReport(snapshot.suite, snapshot.report);
    if (!audit.valid) {
      return blocked("snapshot_quality_report_failed", "Snapshot " + snapshot.id + " failed its source-linked quality report audit.", index + 1);
    }
  }

  const comparisons = [];
  let comparableCount = 0;
  let incompatibleCount = 0;
  for (let index = 1; index < history.snapshots.length; index++) {
    const previous = history.snapshots[index - 1];
    const current = history.snapshots[index];
    const compatible = sameConfiguration(previous.suite.configuration, current.suite.configuration);
    const entry = {
      from: { id: previous.id, recordedAt: previous.recordedAt },
      to: { id: current.id, recordedAt: current.recordedAt },
      comparable: compatible,
      reason: compatible ? null : "suite_configuration_changed",
      fromMetrics: qualityMetrics(previous.report),
      toMetrics: qualityMetrics(current.report),
      deltas: compatible ? {
        integrityPassCount: current.report.summary.integrityPassCount - previous.report.summary.integrityPassCount,
        reproducedCount: current.report.summary.reproducedCount - previous.report.summary.reproducedCount,
        mismatchCount: current.report.summary.mismatchCount - previous.report.summary.mismatchCount,
        blockedCount: current.report.summary.blockedCount - previous.report.summary.blockedCount,
        sensitivityAvailableCount: current.report.summary.sensitivityAvailableCount - previous.report.summary.sensitivityAvailableCount
      } : null
    };
    comparisons.push(entry);
    if (compatible) comparableCount++;
    else incompatibleCount++;
  }

  return {
    schema: OUTPUT_SCHEMA,
    valid: true,
    blocked: false,
    comparisons,
    summary: {
      snapshotCount: history.snapshots.length,
      adjacentComparisonCount: comparisons.length,
      comparableCount,
      incompatibleCount,
      blockedCount: 0
    },
    errors: [],
    evidenceStatus: "chronological_software_quality_report_history_only",
    biologicalValidation: "not_performed",
    statement: "This history compares audited software quality reports. Deltas are counts from software checks only and are not proof of improvement, biological change, feline learning, memory, behavior, health, statistical significance, or causation. Comparisons are withheld when source suite configurations differ. Snapshot inputs are not modified."
  };
}

export { INPUT_SCHEMA as CAT_NEURON_QUALITY_HISTORY_SCHEMA };
