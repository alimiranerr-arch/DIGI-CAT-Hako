// DIGI-CAT Etap 41: integrity audit for chronological quality-report history.
// Rebuilds Etap 40 output from original snapshots and compares canonical content.
// This verifies software-report integrity only, never feline biology.

import { analyzeCatNeuronQualityReportHistory } from "./cat-neuron-quality-report-history.js";

const INPUT_SCHEMA = "digicat-neuron-quality-history-input-1.0";
const OUTPUT_SCHEMA = "digicat-neuron-quality-history-analysis-1.0";
const AUDIT_SCHEMA = "digicat-neuron-quality-history-audit-1.0";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function equal(a, b) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

export function auditCatNeuronQualityReportHistory(history, analysis) {
  const errors = [];
  const add = (code, message) => errors.push({ code, message });

  if (!history || history.schema !== INPUT_SCHEMA || !Array.isArray(history.snapshots)) {
    add("unsupported_history_schema", "History must use " + INPUT_SCHEMA + " and contain snapshots.");
  }
  if (!analysis || analysis.schema !== OUTPUT_SCHEMA) {
    add("unsupported_analysis_schema", "Analysis must use " + OUTPUT_SCHEMA + ".");
  }

  if (errors.length === 0) {
    const expected = analyzeCatNeuronQualityReportHistory(history);
    if (!equal(analysis, expected)) {
      add("history_analysis_content_mismatch", "Stored history analysis differs from a fresh analysis rebuilt from the source snapshots.");
    }
  }

  if (analysis && analysis.biologicalValidation !== "not_performed") {
    add("biological_validation_label_mismatch", "History analysis must state that biological validation was not performed.");
  }
  if (analysis && analysis.evidenceStatus !== "chronological_software_quality_report_history_only") {
    add("evidence_label_mismatch", "History analysis must retain its software-only evidence label.");
  }
  if (analysis && analysis.valid === true && analysis.blocked !== false) {
    add("validity_flag_mismatch", "A valid history analysis must have blocked=false.");
  }
  if (analysis && analysis.valid === false && analysis.blocked !== true) {
    add("blocked_flag_mismatch", "An invalid history analysis must have blocked=true.");
  }

  return {
    schema: AUDIT_SCHEMA,
    valid: errors.length === 0,
    errors,
    summary: {
      errorCount: errors.length,
      checkedHistory: Boolean(history),
      checkedAnalysis: Boolean(analysis),
      rebuiltFromSource: Boolean(history && history.schema === INPUT_SCHEMA &&
        Array.isArray(history.snapshots) && analysis && analysis.schema === OUTPUT_SCHEMA)
    },
    evidenceStatus: "software_history_analysis_integrity_only",
    biologicalValidation: "not_performed",
    statement: "This audit checks whether a stored chronological software quality analysis matches a fresh analysis rebuilt from its source snapshots. It does not validate feline physiology, behavior, learning, consciousness, or biological reliability. Neither input is modified."
  };
}
