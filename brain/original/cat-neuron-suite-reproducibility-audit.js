// DIGI-CAT Etap 35: suite-level deterministic rerun audit.
// Repeats each registered software experiment only after suite integrity passes.
// This is software reproducibility QA, not biological validation.

import { auditCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite-audit.js";
import { verifyCatNeuronExperimentReproducibility } from "./cat-neuron-reproducibility-audit.js";

export function auditCatNeuronSuiteReproducibility(suite) {
  const suiteAudit = auditCatNeuronExperimentSuite(suite);
  const protocolAudits = {};
  const errors = [];

  if (!suiteAudit.valid) {
    return {
      schema: "digicat-neuron-suite-reproducibility-audit-1.0",
      valid: false,
      reproducible: false,
      blocked: true,
      suiteAudit,
      protocolAudits,
      summary: { protocolCount: 0, reproducedCount: 0, mismatchCount: 0, blockedCount: 0 },
      errors: [{ code: "suite_integrity_failed", message: "Protocol reruns were blocked because the suite integrity audit failed." }],
      evidenceStatus: "software_suite_rerun_reproducibility_only",
      biologicalValidation: "not_performed",
      statement: "No reruns were started because the supplied suite did not pass its integrity audit."
    };
  }

  const ids = suite.configuration.protocolIds;
  for (const id of ids) {
    const audit = verifyCatNeuronExperimentReproducibility(suite.results[id]);
    protocolAudits[id] = audit;
    if (!audit.valid) {
      errors.push({ code: "protocol_rerun_blocked", protocolId: id });
    }
  }

  const values = Object.values(protocolAudits);
  const reproducedCount = values.filter(item => item.valid && item.reproducible).length;
  const mismatchCount = values.filter(item => item.valid && !item.reproducible && !item.blocked).length;
  const blockedCount = values.filter(item => item.blocked || !item.valid).length;
  const valid = blockedCount === 0;
  const reproducible = valid && mismatchCount === 0 && reproducedCount === ids.length;

  return {
    schema: "digicat-neuron-suite-reproducibility-audit-1.0",
    valid,
    reproducible,
    blocked: false,
    suiteAudit,
    protocolAudits,
    summary: {
      protocolCount: ids.length,
      reproducedCount,
      mismatchCount,
      blockedCount
    },
    errors,
    evidenceStatus: "software_suite_rerun_reproducibility_only",
    biologicalValidation: "not_performed",
    statement: "Exact reruns assess deterministic repeatability of this software implementation under recorded settings only. They do not establish feline physiological accuracy, biological reproducibility, behavior, learning, consciousness, or numerical convergence."
  };
}
