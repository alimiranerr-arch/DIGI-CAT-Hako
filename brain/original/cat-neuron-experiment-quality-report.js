// DIGI-CAT Etap 38: consolidated experiment quality report.
// Combines existing integrity and deterministic rerun audits without inventing
// a biological-validity score or treating numerical sensitivity as convergence.

import { auditCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite-audit.js";
import { auditCatNeuronSuiteReproducibility } from "./cat-neuron-suite-reproducibility-audit.js";

const SUITE_SCHEMA = "digicat-neuron-experiment-suite-1.0";
const OUTPUT_SCHEMA = "digicat-neuron-experiment-quality-report-1.0";

function blocked(code, message, suiteAudit = null) {
  return {
    schema: OUTPUT_SCHEMA,
    valid: false,
    blocked: true,
    suiteAudit,
    reproducibilityAudit: null,
    protocols: {},
    summary: { protocolCount: 0, integrityPassCount: 0, reproducedCount: 0, mismatchCount: 0, blockedCount: 0, sensitivityAvailableCount: 0 },
    errors: [{ code, message }],
    evidenceStatus: "software_experiment_quality_reporting_only",
    biologicalValidation: "not_performed",
    biologicalReliabilityScore: null,
    statement: "Report generation was blocked. No biological reliability score is calculated."
  };
}

export function createCatNeuronExperimentQualityReport(suite) {
  if (!suite || suite.schema !== SUITE_SCHEMA) {
    return blocked("unsupported_suite_schema", "Input must use " + SUITE_SCHEMA + ".");
  }

  const suiteAudit = auditCatNeuronExperimentSuite(suite);
  if (!suiteAudit.valid) {
    return blocked("suite_integrity_failed", "The suite must pass its integrity audit before quality reporting.", suiteAudit);
  }

  const reproducibilityAudit = auditCatNeuronSuiteReproducibility(suite);
  const protocols = {};
  const ids = suite.configuration.protocolIds;
  for (const id of ids) {
    const outputAudit = suite.outputAudits[id];
    const rerun = reproducibilityAudit.protocolAudits[id];
    const sensitivity = suite.sensitivity[id] ?? null;
    protocols[id] = {
      outputIntegrity: {
        valid: outputAudit.valid === true,
        errorCount: Array.isArray(outputAudit.errors) ? outputAudit.errors.length : null,
        warningCount: Array.isArray(outputAudit.warnings) ? outputAudit.warnings.length : null,
        evidenceStatus: outputAudit.evidenceStatus ?? "software_output_integrity_only"
      },
      deterministicRepeatability: {
        valid: rerun?.valid === true,
        reproducible: rerun?.valid === true && rerun?.reproducible === true,
        blocked: rerun?.blocked === true,
        differenceCount: Array.isArray(rerun?.differences) ? rerun.differences.length : null,
        checksumAlgorithm: rerun?.checksums?.algorithm ?? null
      },
      timeStepSensitivity: {
        included: Boolean(sensitivity),
        runCount: Array.isArray(sensitivity?.runs) ? sensitivity.runs.length : 0,
        testedDts: Array.isArray(sensitivity?.runs) ? sensitivity.runs.map(run => run.dt) : [],
        convergenceAssessed: false,
        biologicalValidation: "not_performed"
      }
    };
  }

  const values = Object.values(protocols);
  const integrityPassCount = values.filter(item => item.outputIntegrity.valid).length;
  const reproducedCount = values.filter(item => item.deterministicRepeatability.reproducible).length;
  const mismatchCount = values.filter(item => item.deterministicRepeatability.valid && !item.deterministicRepeatability.reproducible).length;
  const blockedCount = values.filter(item => item.deterministicRepeatability.blocked || !item.deterministicRepeatability.valid).length;
  const sensitivityAvailableCount = values.filter(item => item.timeStepSensitivity.included).length;
  const valid = integrityPassCount === ids.length && blockedCount === 0;

  return {
    schema: OUTPUT_SCHEMA,
    valid,
    blocked: false,
    suiteAudit,
    reproducibilityAudit,
    protocols,
    summary: {
      protocolCount: ids.length,
      integrityPassCount,
      reproducedCount,
      mismatchCount,
      blockedCount,
      sensitivityAvailableCount
    },
    errors: [],
    evidenceStatus: "software_experiment_quality_reporting_only",
    biologicalValidation: "not_performed",
    biologicalReliabilityScore: null,
    statement: "This report consolidates software output integrity, exact deterministic rerun status, and the presence of time-step sensitivity runs. These are separate software-quality checks, not a combined biological reliability score. Time-step sensitivity does not establish numerical convergence. No feline physiological validation, biological reproducibility, behavior accuracy, statistical significance, or consciousness claim is made. The input suite is not modified."
  };
}
