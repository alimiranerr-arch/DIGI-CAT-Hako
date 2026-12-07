// DIGI-CAT Etap 36: compare two independently generated experiment suites.
// Requires matching configuration and successful suite integrity + deterministic rerun audits.
// This is software-only reproducibility QA, not biological validation.

import { auditCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite-audit.js";
import { auditCatNeuronSuiteReproducibility } from "./cat-neuron-suite-reproducibility-audit.js";

const SUITE_SCHEMA = "digicat-neuron-experiment-suite-1.0";
const MAX_DIFFERENCES_PER_PROTOCOL = 50;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (isRecord(value)) {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function collectDifferences(left, right, path, output) {
  if (output.length >= MAX_DIFFERENCES_PER_PROTOCOL) return;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) {
      output.push({ path, kind: "type_mismatch" });
      return;
    }
    if (left.length !== right.length) {
      output.push({ path: path + ".length", kind: "value_mismatch" });
    }
    const count = Math.min(left.length, right.length);
    for (let index = 0; index < count && output.length < MAX_DIFFERENCES_PER_PROTOCOL; index++) {
      collectDifferences(left[index], right[index], path + "[" + index + "]", output);
    }
    return;
  }
  if (isRecord(left) || isRecord(right)) {
    if (!isRecord(left) || !isRecord(right)) {
      output.push({ path, kind: "type_mismatch" });
      return;
    }
    const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
    for (const key of keys) {
      if (output.length >= MAX_DIFFERENCES_PER_PROTOCOL) break;
      if (!Object.prototype.hasOwnProperty.call(left, key) ||
          !Object.prototype.hasOwnProperty.call(right, key)) {
        output.push({ path: path ? path + "." + key : key, kind: "key_mismatch" });
      } else {
        collectDifferences(left[key], right[key], path ? path + "." + key : key, output);
      }
    }
    return;
  }
  if (!Object.is(left, right)) {
    output.push({ path, kind: "value_mismatch" });
  }
}

function blockedReport(code, message, referenceAudit, candidateAudit) {
  return {
    schema: "digicat-neuron-suite-pair-comparison-1.0",
    valid: false,
    identical: false,
    blocked: true,
    referenceAudit,
    candidateAudit,
    protocolComparisons: {},
    summary: { protocolCount: 0, identicalCount: 0, mismatchCount: 0, blockedCount: 0 },
    errors: [{ code, message }],
    evidenceStatus: "software_suite_pair_comparison_only",
    biologicalValidation: "not_performed",
    statement: "The pair comparison was blocked before result comparison. No biological inference is available."
  };
}

export function compareCatNeuronExperimentSuites(reference, candidate) {
  if (!reference || reference.schema !== SUITE_SCHEMA ||
      !candidate || candidate.schema !== SUITE_SCHEMA) {
    return blockedReport(
      "unsupported_suite_schema",
      "Both inputs must be experiment suites using " + SUITE_SCHEMA + ".",
      null,
      null
    );
  }

  const referenceAudit = auditCatNeuronExperimentSuite(reference);
  const candidateAudit = auditCatNeuronExperimentSuite(candidate);
  if (!referenceAudit.valid || !candidateAudit.valid) {
    return blockedReport(
      "suite_integrity_failed",
      "Both suites must pass their independent integrity audits before comparison.",
      referenceAudit,
      candidateAudit
    );
  }

  const referenceConfig = canonical(reference.configuration);
  const candidateConfig = canonical(candidate.configuration);
  if (JSON.stringify(referenceConfig) !== JSON.stringify(candidateConfig)) {
    return blockedReport(
      "suite_configuration_mismatch",
      "Suite configurations must match exactly; use the dedicated time-step sensitivity tool for dt changes.",
      referenceAudit,
      candidateAudit
    );
  }

  const referenceRerun = auditCatNeuronSuiteReproducibility(reference);
  const candidateRerun = auditCatNeuronSuiteReproducibility(candidate);
  if (!referenceRerun.valid || !candidateRerun.valid ||
      !referenceRerun.reproducible || !candidateRerun.reproducible) {
    return blockedReport(
      "suite_reproducibility_failed",
      "Both suites must independently reproduce exactly before pair comparison.",
      referenceAudit,
      candidateAudit
    );
  }

  const protocolComparisons = {};
  let identicalCount = 0;
  let mismatchCount = 0;
  for (const protocolId of reference.configuration.protocolIds) {
    const differences = [];
    collectDifferences(
      reference.results[protocolId],
      candidate.results[protocolId],
      "",
      differences
    );
    const identical = differences.length === 0;
    if (identical) identicalCount++;
    else mismatchCount++;
    protocolComparisons[protocolId] = {
      identical,
      differenceCountReported: differences.length,
      differenceLimit: MAX_DIFFERENCES_PER_PROTOCOL,
      differences
    };
  }

  const protocolCount = reference.configuration.protocolIds.length;
  const valid = true;
  const identical = mismatchCount === 0 && identicalCount === protocolCount;
  return {
    schema: "digicat-neuron-suite-pair-comparison-1.0",
    valid,
    identical,
    blocked: false,
    referenceAudit,
    candidateAudit,
    referenceRerun,
    candidateRerun,
    protocolComparisons,
    summary: { protocolCount, identicalCount, mismatchCount, blockedCount: 0 },
    errors: [],
    evidenceStatus: "software_suite_pair_comparison_only",
    biologicalValidation: "not_performed",
    statement: "An exact match means two independently generated packages from this software implementation contain identical experiment results under the same declared configuration. A mismatch is a software-output difference, not a biological effect. This does not establish feline physiology, behavior, learning, consciousness, statistical significance, or biological reproducibility."
  };
}
