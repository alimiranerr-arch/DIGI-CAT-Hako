// Etap 58: compare software pathway assumptions with the granularity of available feline DTI evidence.
// Behavioral populations are not anatomical regions. A tract family without endpoints cannot validate a directed model edge.

import { CAT_NEURAL_PATHWAYS } from "./cat-biophysical-neurons.js";
import { CAT_REGION_CONNECTIVITY_EVIDENCE } from "./cat-region-connectivity-evidence.js";

const VALID_GROUPS = new Set(["eat", "play", "rest", "explore"]);

export function auditModelPathwayEvidenceCompatibility(
  pathways = CAT_NEURAL_PATHWAYS,
  evidenceRecords = CAT_REGION_CONNECTIVITY_EVIDENCE
) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(pathways)) {
    return {
      schema: "digicat-model-pathway-compatibility-audit-1.0",
      valid: false,
      errors: ["pathways must be an array"],
      warnings,
      checkedPathways: 0,
      compatiblePathways: 0,
      modelAssumptions: 0,
      endpointEvidenceMissing: 0,
      biologicalValidation: "not_performed"
    };
  }
  if (!Array.isArray(evidenceRecords)) {
    return {
      schema: "digicat-model-pathway-compatibility-audit-1.0",
      valid: false,
      errors: ["evidenceRecords must be an array"],
      warnings,
      checkedPathways: pathways.length,
      compatiblePathways: 0,
      modelAssumptions: 0,
      endpointEvidenceMissing: pathways.length,
      biologicalValidation: "not_performed"
    };
  }

  const ids = new Set();
  const results = pathways.map((pathway, index) => {
    if (!pathway || typeof pathway !== "object") {
      errors.push("pathways[" + index + "] must be an object");
      return { pathwayId: null, status: "invalid_record", reason: "pathway record is not an object" };
    }
    if (typeof pathway.id !== "string" || !pathway.id.trim()) {
      errors.push("pathways[" + index + "].id is required");
    } else if (ids.has(pathway.id)) {
      errors.push("duplicate model pathway id: " + pathway.id);
    } else {
      ids.add(pathway.id);
    }
    if (!VALID_GROUPS.has(pathway.from) || !VALID_GROUPS.has(pathway.to)) {
      errors.push("pathways[" + index + "] must use known computational population names");
    }
    if (typeof pathway.region !== "string" || !pathway.region.trim()) {
      errors.push("pathways[" + index + "].region description is required");
    }
    if (pathway.from === pathway.to) {
      warnings.push("pathways[" + index + "] begins and ends in the same computational population");
    }
    return {
      pathwayId: pathway.id ?? null,
      fromPopulation: pathway.from ?? null,
      toPopulation: pathway.to ?? null,
      descriptiveRegionLabel: pathway.region ?? null,
      status: "model_assumption_not_anatomically_validated",
      reason: "The model endpoints are behavioral/computational populations, while the available DTI records list macroscopic tract families without resolved regional endpoints.",
      matchingDtiEvidenceIds: [],
      requiredForComparison: [
        "source-backed anatomical endpoint for the model's source",
        "source-backed anatomical endpoint for the model's target",
        "an explicit, reviewed mapping from model population to anatomical region"
      ]
    };
  });

  const resolvedEndpointRecords = evidenceRecords.filter((record) =>
    record && typeof record.fromRegion === "string" && record.fromRegion.trim() &&
    typeof record.toRegion === "string" && record.toRegion.trim()
  );
  const compatiblePathways = results.filter((item) => item.status === "compatible_source_supported_edge").length;
  const modelAssumptions = results.filter((item) => item.status === "model_assumption_not_anatomically_validated").length;
  const endpointEvidenceMissing = results.length - compatiblePathways;

  if (resolvedEndpointRecords.length === 0 && pathways.length) {
    warnings.push("No DTI evidence record contains resolved regional endpoints; no model pathway can be confirmed as a region-to-region edge.");
  }
  if (pathways.length) {
    warnings.push("Computational populations (eat/play/rest/explore) must not be treated as anatomical regions.");
  }

  return {
    schema: "digicat-model-pathway-compatibility-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    checkedPathways: pathways.length,
    evidenceRecordsReviewed: evidenceRecords.length,
    resolvedEndpointEvidenceRecords: resolvedEndpointRecords.length,
    compatiblePathways,
    modelAssumptions,
    endpointEvidenceMissing,
    results,
    biologicalValidation: "not_performed",
    note: "This audit checks schema and evidence granularity only. It does not establish biological connectivity, pathway function, direction, synapse counts or connection strength."
  };
}
