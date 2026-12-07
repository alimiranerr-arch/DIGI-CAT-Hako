// DIGI-CAT Etap 32: integrity audit for the complete experiment suite.
// Structural consistency only; never a biological validity test.

import { auditCatNeuronExperimentResult } from "./cat-neuron-experiment-result-audit.js";

const SUITE_SCHEMA = "digicat-neuron-experiment-suite-1.0";
const GROUPS = ["eat", "play", "rest", "explore"];

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function sameNumber(a, b, tolerance = 1e-8) {
  return finite(a) && finite(b) && Math.abs(a - b) <= tolerance;
}

export function auditCatNeuronExperimentSuite(suite) {
  const errors = [];
  const warnings = [];
  const add = (code, message) => errors.push({ code, message });

  if (!suite || suite.schema !== SUITE_SCHEMA) {
    return {
      schema: "digicat-neuron-experiment-suite-audit-1.0",
      valid: false,
      errors: [{ code: "unsupported_schema", message: "Suite must use " + SUITE_SCHEMA }],
      warnings,
      evidenceStatus: "software_suite_integrity_only",
      biologicalValidation: "not_performed"
    };
  }

  const config = suite.configuration;
  const protocolIds = config?.protocolIds;
  if (!config || !Array.isArray(protocolIds) || protocolIds.length === 0 ||
      protocolIds.some(id => typeof id !== "string" || !id) ||
      new Set(protocolIds).size !== protocolIds.length) {
    add("invalid_protocol_manifest", "Configuration must list unique non-empty protocol IDs");
  }

  if (!finite(config?.dt) || config.dt <= 0 || config.dt > 0.1 ||
      !finite(config?.sampleInterval) || config.sampleInterval < config.dt) {
    add("invalid_suite_timing", "Suite dt and sample interval are invalid");
  }
  if (typeof config?.plasticityEnabled !== "boolean" ||
      typeof config?.sensitivityIncluded !== "boolean" ||
      !Array.isArray(config?.sensitivityDts)) {
    add("invalid_suite_configuration", "Suite configuration fields are incomplete");
  }
  if (config?.sensitivityIncluded) {
    if (!config.sensitivityDts.length ||
        config.sensitivityDts.some(dt => !finite(dt) || dt <= 0 || dt > config.sampleInterval) ||
        new Set(config.sensitivityDts).size !== config.sensitivityDts.length) {
      add("invalid_sensitivity_manifest", "Sensitivity steps must be unique, positive, and no larger than sampleInterval");
    }
  } else if (config?.sensitivityDts?.length) {
    add("unexpected_sensitivity_manifest", "Sensitivity steps must be empty when sensitivity is disabled");
  }

  if (suite.interpretation?.scope !== "deterministic_software_experiment_quality_and_numerical_sensitivity" ||
      suite.interpretation?.biologicalValidation !== "not_performed" ||
      suite.interpretation?.felineParameterCalibration !== "not_available" ||
      suite.interpretation?.statisticalSignificance !== "not_tested") {
    add("suite_evidence_label_mismatch", "Suite must preserve its software-only, unvalidated evidence labels");
  }

  const results = suite.results && typeof suite.results === "object" ? suite.results : {};
  const outputAudits = suite.outputAudits && typeof suite.outputAudits === "object" ? suite.outputAudits : {};
  const comparisons = suite.comparisons && typeof suite.comparisons === "object" ? suite.comparisons : {};
  const sensitivity = suite.sensitivity && typeof suite.sensitivity === "object" ? suite.sensitivity : {};

  for (const id of Array.isArray(protocolIds) ? protocolIds : []) {
    const result = results[id];
    if (!result) {
      add("missing_protocol_result", "Missing experiment result for " + id);
      continue;
    }
    if (result.experiment?.protocolId !== id) {
      add("protocol_result_id_mismatch", "Result key and embedded protocol ID differ for " + id);
    }
    const actualAudit = auditCatNeuronExperimentResult(result);
    if (!actualAudit.valid) {
      add("invalid_protocol_result", "Experiment result failed its own integrity audit: " + id);
    }
    if (!outputAudits[id] || outputAudits[id].valid !== true ||
        outputAudits[id].schema !== "digicat-neuron-experiment-result-audit-1.0") {
      add("missing_or_failed_output_audit", "Missing successful stored output audit for " + id);
    }
    if (result.experiment?.dt !== config?.dt ||
        result.experiment?.sampleInterval !== config?.sampleInterval ||
        result.experiment?.plasticityEnabled !== config?.plasticityEnabled) {
      add("protocol_configuration_mismatch", "Experiment settings differ from suite manifest for " + id);
    }
  }

  for (const id of Object.keys(results)) {
    if (!Array.isArray(protocolIds) || !protocolIds.includes(id)) {
      add("unexpected_protocol_result", "Unexpected result key: " + id);
    }
  }
  for (const id of Object.keys(outputAudits)) {
    if (!Array.isArray(protocolIds) || !protocolIds.includes(id)) {
      add("unexpected_output_audit", "Unexpected output audit key: " + id);
    }
  }

  const baselineId = config?.baselineProtocolId;
  if (!Array.isArray(protocolIds) || !protocolIds.includes(baselineId)) {
    add("invalid_baseline_protocol", "Baseline protocol must be included in the suite manifest");
  }
  const expectedComparisonIds = (Array.isArray(protocolIds) ? protocolIds : [])
    .filter(id => id !== baselineId).sort();
  const actualComparisonIds = Object.keys(comparisons).sort();
  if (JSON.stringify(expectedComparisonIds) !== JSON.stringify(actualComparisonIds)) {
    add("comparison_manifest_mismatch", "Comparisons must exist exactly once for every non-baseline protocol");
  }
  for (const id of Object.keys(comparisons)) {
    const comparison = comparisons[id];
    if (!comparison || comparison.schema !== "digicat-neuron-experiment-comparison-1.0" ||
        comparison.comparison?.referenceProtocolId !== baselineId ||
        comparison.comparison?.candidateProtocolId !== id ||
        !Number.isInteger(comparison.comparison?.matchedSampleCount) ||
        comparison.comparison.matchedSampleCount < 2 ||
        comparison.interpretation?.biologicalValidation !== "not_performed") {
      add("invalid_protocol_comparison", "Comparison metadata is inconsistent for " + id);
    }
  }

  const expectedSensitivityIds = config?.sensitivityIncluded && Array.isArray(protocolIds)
    ? [...protocolIds].sort() : [];
  const actualSensitivityIds = Object.keys(sensitivity).sort();
  if (JSON.stringify(expectedSensitivityIds) !== JSON.stringify(actualSensitivityIds)) {
    add("sensitivity_manifest_mismatch", "Sensitivity reports must match the enabled protocol manifest");
  }
  for (const id of Object.keys(sensitivity)) {
    const report = sensitivity[id];
    const expectedDts = config?.sensitivityDts ?? [];
    if (!report || report.schema !== "digicat-neuron-timestep-sensitivity-1.0" ||
        report.experiment?.protocolId !== id ||
        !sameNumber(report.experiment?.referenceDt, config?.dt) ||
        !sameNumber(report.experiment?.sampleInterval, config?.sampleInterval) ||
        report.experiment?.plasticityEnabled !== config?.plasticityEnabled ||
        report.interpretation?.biologicalValidation !== "not_performed" ||
        !Array.isArray(report.runs) ||
        JSON.stringify(report.runs.map(run => run.dt)) !== JSON.stringify(expectedDts)) {
      add("invalid_sensitivity_report", "Sensitivity report does not match suite settings for " + id);
    }
  }

  const expectedCounts = {
    protocolCount: Array.isArray(protocolIds) ? protocolIds.length : 0,
    validOutputCount: Array.isArray(protocolIds)
      ? protocolIds.filter(id => outputAudits[id]?.valid === true).length : 0,
    comparisonCount: expectedComparisonIds.length,
    sensitivityAuditCount: expectedSensitivityIds.length
  };
  for (const [key, expected] of Object.entries(expectedCounts)) {
    if (suite.summary?.[key] !== expected) {
      add("suite_summary_mismatch", "summary." + key + " does not match the suite contents");
    }
  }

  if (Object.keys(results).length !== expectedCounts.protocolCount) {
    add("protocol_result_count_mismatch", "Result count does not match protocol manifest");
  }
  if (Object.keys(outputAudits).length !== expectedCounts.protocolCount) {
    add("output_audit_count_mismatch", "Output audit count does not match protocol manifest");
  }

  if (warnings.length === 0 && expectedCounts.protocolCount === 0) {
    warnings.push("No experiment protocols were available to inspect.");
  }

  return {
    schema: "digicat-neuron-experiment-suite-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      protocolCount: expectedCounts.protocolCount,
      resultCount: Object.keys(results).length,
      comparisonCount: Object.keys(comparisons).length,
      sensitivityAuditCount: Object.keys(sensitivity).length,
      checkedNeuronGroups: [...GROUPS]
    },
    evidenceStatus: "software_suite_integrity_only",
    biologicalValidation: "not_performed",
    statement: "This audit checks internal consistency of a software experiment bundle only. It does not validate feline biology, behavior, learning, consciousness, or numerical convergence."
  };
}
