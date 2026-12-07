// DIGI-CAT Etap 39: integrity audit for consolidated experiment quality reports.
// Rebuilds the expected report from its source suite and compares canonical data.
// Structural report integrity only; it does not validate feline biology.

import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";

const REPORT_SCHEMA = "digicat-neuron-experiment-quality-report-1.0";
const AUDIT_SCHEMA = "digicat-neuron-experiment-quality-report-audit-1.0";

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

export function auditCatNeuronExperimentQualityReport(suite, report) {
  const errors = [];
  const add = (code, message) => errors.push({ code, message });

  if (!report || report.schema !== REPORT_SCHEMA) {
    add("unsupported_report_schema", "Report must use " + REPORT_SCHEMA + ".");
  }
  if (!suite || suite.schema !== "digicat-neuron-experiment-suite-1.0") {
    add("unsupported_suite_schema", "A supported source experiment suite is required.");
  }

  if (errors.length === 0) {
    const expected = createCatNeuronExperimentQualityReport(suite);
    if (!equal(report, expected)) {
      add("quality_report_content_mismatch", "Stored report differs from a fresh report rebuilt from the source suite.");
    }
  }

  if (report && report.biologicalReliabilityScore !== null) {
    add("biological_score_must_be_null", "A biological reliability score must not be asserted.");
  }
  if (report && report.biologicalValidation !== "not_performed") {
    add("biological_validation_label_mismatch", "Report must state that biological validation was not performed.");
  }
  if (report && report.evidenceStatus !== "software_experiment_quality_reporting_only") {
    add("evidence_label_mismatch", "Report must retain its software-only evidence label.");
  }

  return {
    schema: AUDIT_SCHEMA,
    valid: errors.length === 0,
    errors,
    summary: {
      errorCount: errors.length,
      checkedReport: Boolean(report),
      rebuiltFromSource: Boolean(suite && suite.schema === "digicat-neuron-experiment-suite-1.0" &&
        report && report.schema === REPORT_SCHEMA)
    },
    evidenceStatus: "software_quality_report_integrity_only",
    biologicalValidation: "not_performed",
    statement: "This audit checks whether a stored software quality report matches a fresh report rebuilt from its source suite. It does not validate feline physiology, behavior, learning, consciousness, or biological reliability. Neither input is modified."
  };
}
