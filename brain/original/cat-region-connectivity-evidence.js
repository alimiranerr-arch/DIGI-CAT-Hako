// Etap 57: source-tracked feline macroscopic white-matter pathway evidence.
// DTI tractography does not, by itself, establish exact endpoints, synapses or signal direction.

import { CAT_ANATOMY_REFERENCE } from "./cat-anatomy-reference.js";

export const CAT_CONNECTIVITY_EVIDENCE_SOURCES = Object.freeze({
  johnson_2020_feline_dti: Object.freeze({
    id: "johnson_2020_feline_dti",
    citation: "Johnson et al. (2020), Frontiers in Neuroanatomy",
    doi: "10.3389/fnana.2020.00001",
    url: "https://doi.org/10.3389/fnana.2020.00001",
    sourceType: "peer_reviewed_feline_dti_atlas",
    species: "Felis catus",
    sampleSize: 8,
    modality: "in-vivo diffusion tensor MRI / deterministic tractography",
    limitations: Object.freeze([
      "Macroscopic tractography is not a map of individual axons or synapses.",
      "Tractography alone does not establish direction of information flow.",
      "This registry does not encode precise regional endpoints or connection strength."
    ])
  })
});

const tractSource = CAT_ANATOMY_REFERENCE.whiteMatterAtlas.tracts;

export const CAT_REGION_CONNECTIVITY_EVIDENCE = Object.freeze(
  tractSource.map((tract) => Object.freeze({
    id: "dti_" + tract.id,
    tractId: tract.id,
    label: tract.label,
    tractClass: tract.class,
    fromRegion: null,
    toRegion: null,
    directionality: "not_determined_by_dti",
    evidenceStatus: "macroscopic_tractography_reported",
    sourceIds: Object.freeze(["johnson_2020_feline_dti"]),
    scope: "The feline DTI atlas lists this macroscopic white-matter pathway. Exact regional endpoints and directed signal flow are not asserted by this registry."
  }))
);

export function getConnectivityEvidenceForTract(tractId, records = CAT_REGION_CONNECTIVITY_EVIDENCE) {
  return records.filter((record) => record.tractId === tractId);
}

export function auditCatRegionConnectivityEvidence(
  records = CAT_REGION_CONNECTIVITY_EVIDENCE,
  sources = CAT_CONNECTIVITY_EVIDENCE_SOURCES,
  atlasTracts = CAT_ANATOMY_REFERENCE.whiteMatterAtlas.tracts
) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(records)) {
    return {
      schema: "digicat-region-connectivity-evidence-audit-1.0",
      valid: false, errors: ["records must be an array"], warnings, checkedRecords: 0
    };
  }
  const ids = new Set();
  const tractIds = new Set();
  const knownTracts = new Map((Array.isArray(atlasTracts) ? atlasTracts : []).map((tract) => [tract.id, tract]));
  for (const [index, record] of records.entries()) {
    if (!record || typeof record !== "object") {
      errors.push("records[" + index + "] must be an object");
      continue;
    }
    if (typeof record.id !== "string" || !record.id.trim()) errors.push("records[" + index + "].id is required");
    else if (ids.has(record.id)) errors.push("duplicate evidence id: " + record.id);
    else ids.add(record.id);
    if (typeof record.tractId !== "string" || !knownTracts.has(record.tractId)) {
      errors.push("records[" + index + "] references an unknown feline DTI tract");
    } else {
      if (tractIds.has(record.tractId)) errors.push("duplicate tract evidence: " + record.tractId);
      tractIds.add(record.tractId);
      const atlasTract = knownTracts.get(record.tractId);
      if (record.label !== atlasTract.label) errors.push("records[" + index + "] label differs from the anatomy atlas");
      if (record.tractClass !== atlasTract.class) errors.push("records[" + index + "] tractClass differs from the anatomy atlas");
    }
    if (record.fromRegion !== null || record.toRegion !== null) {
      errors.push("regional endpoints must remain null until supported by endpoint-level source data");
    }
    if (record.directionality !== "not_determined_by_dti") errors.push("directionality must remain not_determined_by_dti");
    if (record.evidenceStatus !== "macroscopic_tractography_reported") errors.push("unsupported connectivity evidenceStatus");
    if (!Array.isArray(record.sourceIds) || record.sourceIds.length === 0) {
      errors.push("records[" + index + "] requires sourceIds");
    } else {
      for (const sourceId of record.sourceIds) {
        if (!sources?.[sourceId]) errors.push("records[" + index + "] references an unknown source: " + sourceId);
      }
    }
    if (typeof record.scope !== "string" || !record.scope.trim()) errors.push("records[" + index + "].scope is required");
    if ("weight" in record || "connectionStrength" in record || "synapseCount" in record) {
      errors.push("unsupported quantitative connection fields must not be added without source measurements");
    }
  }
  if (tractIds.size < knownTracts.size) warnings.push("Some atlas tracts have no evidence record.");
  return {
    schema: "digicat-region-connectivity-evidence-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    checkedRecords: records.length,
    checkedAtlasTracts: knownTracts.size,
    registeredTracts: tractIds.size,
    directedRegionalEdges: records.filter((record) => record?.fromRegion && record?.toRegion && record?.directionality === "directed").length,
    endpointResolution: "not_encoded_without_endpoint_level_evidence",
    biologicalValidation: "source_registry_integrity_only",
    note: "A passing audit verifies consistency with the curated feline DTI tract list; it does not establish a region-to-region connectome, synaptic topology, direction or connection strength."
  };
}
