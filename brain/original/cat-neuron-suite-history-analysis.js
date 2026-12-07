// DIGI-CAT Etap 37: chronological comparison of independently recorded suite snapshots.
// Each snapshot must carry a caller-supplied ISO timestamp and a valid suite.
// Reports adjacent changes only; it never infers biological trends.

import { auditCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite-audit.js";
import { compareCatNeuronExperimentSuites } from "./cat-neuron-suite-pair-comparison.js";

const INPUT_SCHEMA = "digicat-neuron-suite-history-input-1.0";
const OUTPUT_SCHEMA = "digicat-neuron-suite-history-analysis-1.0";
const SUITE_SCHEMA = "digicat-neuron-experiment-suite-1.0";

function blocked(code, message, checkedCount = 0) {
  return {
    schema: OUTPUT_SCHEMA,
    valid: false,
    blocked: true,
    comparisons: [],
    summary: { snapshotCount: checkedCount, adjacentComparisonCount: 0, identicalCount: 0, changedCount: 0, blockedCount: 0 },
    errors: [{ code, message }],
    evidenceStatus: "chronological_software_output_comparison_only",
    biologicalValidation: "not_performed",
    statement: "Analysis was blocked. No biological or behavioral trend can be inferred."
  };
}

export function analyzeCatNeuronSuiteHistory(history) {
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
    if (!snapshot.suite || snapshot.suite.schema !== SUITE_SCHEMA) {
      return blocked("invalid_snapshot_suite", "Every snapshot must contain a registered experiment suite.", index);
    }
    const audit = auditCatNeuronExperimentSuite(snapshot.suite);
    if (!audit.valid) {
      return blocked("snapshot_integrity_failed", "Snapshot " + snapshot.id + " failed its suite integrity audit.", index + 1);
    }
  }

  const comparisons = [];
  let identicalCount = 0;
  let changedCount = 0;
  let blockedCount = 0;
  for (let index = 1; index < history.snapshots.length; index++) {
    const previous = history.snapshots[index - 1];
    const current = history.snapshots[index];
    const report = compareCatNeuronExperimentSuites(previous.suite, current.suite);
    const entry = {
      from: { id: previous.id, recordedAt: previous.recordedAt },
      to: { id: current.id, recordedAt: current.recordedAt },
      valid: report.valid,
      blocked: report.blocked,
      identical: report.valid ? report.identical : null,
      report
    };
    comparisons.push(entry);
    if (!report.valid || report.blocked) blockedCount++;
    else if (report.identical) identicalCount++;
    else changedCount++;
  }

  return {
    schema: OUTPUT_SCHEMA,
    valid: blockedCount === 0,
    blocked: false,
    comparisons,
    summary: {
      snapshotCount: history.snapshots.length,
      adjacentComparisonCount: comparisons.length,
      identicalCount,
      changedCount,
      blockedCount
    },
    errors: [],
    evidenceStatus: "chronological_software_output_comparison_only",
    biologicalValidation: "not_performed",
    statement: "This report compares software experiment packages in caller-supplied chronological order. A changed output is not evidence of feline neural change, learning, memory, behavior, health, or consciousness. It does not establish biological reproducibility, statistical significance, or causation. Source snapshots are not modified."
  };
}

export { INPUT_SCHEMA as CAT_NEURON_SUITE_HISTORY_SCHEMA };
