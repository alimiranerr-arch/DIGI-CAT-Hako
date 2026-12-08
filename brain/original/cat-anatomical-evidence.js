// Etap 55: traceable evidence metadata for feline anatomical quantities.
// This registry records what the cited source supports and what it does not.
// It does not create new biological measurements or calibrate simulator parameters.

export const CAT_EVIDENCE_SOURCES = Object.freeze({
  jardim_messeder_2017: Object.freeze({
    id: "jardim_messeder_2017",
    citation: "Jardim-Messeder et al. (2017), Frontiers in Neuroanatomy",
    doi: "10.3389/fnana.2017.00118",
    url: "https://doi.org/10.3389/fnana.2017.00118",
    sourceType: "peer_reviewed_primary_research",
    species: "Felis catus",
    sampleSize: 1,
    method: "isotropic fractionator",
    limitations: Object.freeze([
      "The quantitative estimate is based on one studied domestic cat.",
      "The olfactory bulb was unavailable and is excluded from the reported whole-brain total.",
      "Several structures are reported only as a combined remainder, not as separate regional counts."
    ])
  })
});

export const CAT_ANATOMICAL_EVIDENCE = Object.freeze([
  Object.freeze({
    id: "whole_brain_neuron_total",
    entity: "totalBrainNeurons",
    region: "whole_brain_excluding_olfactory_bulb",
    quantity: 1_215_210_000,
    unit: "neurons",
    evidenceStatus: "measured_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Both hemispheres; olfactory bulb excluded because it was unavailable in the studied specimen."
  }),
  Object.freeze({
    id: "cerebellum_neuron_count",
    entity: "cerebellum",
    region: "cerebellum",
    quantity: 942_900_000,
    unit: "neurons",
    evidenceStatus: "measured_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Reported separately in the source table."
  }),
  Object.freeze({
    id: "cortex_plus_hippocampus_neuron_count",
    entity: "cortex_plus_hippocampus",
    region: "cortex_and_hippocampus",
    quantity: 249_830_000,
    unit: "neurons",
    evidenceStatus: "measured_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Combined source value before deriving the cortex-only estimate."
  }),
  Object.freeze({
    id: "hippocampus_neuron_count",
    entity: "hippocampus",
    region: "hippocampus",
    quantity: 8_050_000,
    unit: "neurons",
    evidenceStatus: "measured_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Reported separately in the source table."
  }),
  Object.freeze({
    id: "cerebral_cortex_neuron_count",
    entity: "cerebral_cortex",
    region: "cerebral_cortex_excluding_hippocampus",
    quantity: 241_780_000,
    unit: "neurons",
    evidenceStatus: "derived_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    derivation: "249,830,000 cortex-plus-hippocampus estimate minus 8,050,000 hippocampus estimate.",
    scopeNote: "Arithmetic derivation from two source-reported values; not a separately reported direct count."
  }),
  Object.freeze({
    id: "rest_of_brain_neuron_count",
    entity: "rest_of_brain",
    region: "combined_diencephalon_striatum_midbrain_pons_medulla",
    quantity: 22_470_000,
    unit: "neurons",
    evidenceStatus: "measured_estimate",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Combined remainder; source does not provide separate counts for each included structure."
  }),
  Object.freeze({
    id: "olfactory_bulb_neuron_count",
    entity: "olfactory_bulb",
    region: "olfactory_bulb",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_measured",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Olfactory bulb was unavailable in the studied cat; no count is inferred."
  }),
  Object.freeze({
    id: "thalamus_neuron_count",
    entity: "thalamus",
    region: "thalamus",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Included in the combined remainder; no separate thalamic count is supplied."
  }),
  Object.freeze({
    id: "hypothalamus_neuron_count",
    entity: "hypothalamus",
    region: "hypothalamus",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Included in the combined remainder; no separate hypothalamic count is supplied."
  }),
  Object.freeze({
    id: "basal_ganglia_neuron_count",
    entity: "basal_ganglia",
    region: "basal_ganglia",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Striatum/basal ganglia are part of the combined remainder; no separate count is supplied."
  }),
  Object.freeze({
    id: "midbrain_neuron_count",
    entity: "midbrain",
    region: "midbrain",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Included in the combined remainder; no separate midbrain count is supplied."
  }),
  Object.freeze({
    id: "pons_neuron_count",
    entity: "pons",
    region: "pons",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Included in the combined remainder; no separate pontine count is supplied."
  }),
  Object.freeze({
    id: "medulla_neuron_count",
    entity: "medulla",
    region: "medulla",
    quantity: null,
    unit: "neurons",
    evidenceStatus: "not_separately_reported",
    sourceId: "jardim_messeder_2017",
    sampleSize: 1,
    scopeNote: "Included in the combined remainder; no separate medullary count is supplied."
  })
]);

const ALLOWED_STATUSES = new Set([
  "measured_estimate",
  "derived_estimate",
  "inferred",
  "not_measured",
  "not_separately_reported",
  "illustrative_assumption"
]);

export function auditCatAnatomicalEvidence(records = CAT_ANATOMICAL_EVIDENCE, sources = CAT_EVIDENCE_SOURCES) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(records)) {
    return { schema: "digicat-anatomical-evidence-audit-1.0", valid: false, errors: ["records must be an array"], warnings, checkedRecords: 0 };
  }
  const ids = new Set();
  for (const [index, record] of records.entries()) {
    if (!record || typeof record !== "object") {
      errors.push("records[" + index + "] must be an object");
      continue;
    }
    if (typeof record.id !== "string" || !record.id.trim()) errors.push("records[" + index + "].id is required");
    else if (ids.has(record.id)) errors.push("duplicate evidence id: " + record.id);
    else ids.add(record.id);
    if (!sources?.[record.sourceId]) errors.push("records[" + index + "] references an unknown source");
    if (record.species && record.species !== "Felis catus") errors.push("records[" + index + "] has an unsupported species label");
    if (!ALLOWED_STATUSES.has(record.evidenceStatus)) errors.push("records[" + index + "] has an unsupported evidenceStatus");
    if (typeof record.entity !== "string" || !record.entity) errors.push("records[" + index + "].entity is required");
    if (typeof record.region !== "string" || !record.region) errors.push("records[" + index + "].region is required");
    if (typeof record.unit !== "string" || !record.unit) errors.push("records[" + index + "].unit is required");
    if (!Number.isSafeInteger(record.sampleSize) || record.sampleSize < 1) errors.push("records[" + index + "].sampleSize must be a positive safe integer");
    if (record.evidenceStatus === "not_measured" || record.evidenceStatus === "not_separately_reported") {
      if (record.quantity !== null) errors.push("unreported quantities must remain null");
    } else if (typeof record.quantity !== "number" || !Number.isFinite(record.quantity) || record.quantity < 0) {
      errors.push("quantified evidence must have a finite non-negative quantity");
    }
    if (record.evidenceStatus === "derived_estimate" && (typeof record.derivation !== "string" || !record.derivation.trim())) {
      errors.push("derived estimates require a derivation note");
    }
    if (typeof record.scopeNote !== "string" || !record.scopeNote.trim()) errors.push("records[" + index + "].scopeNote is required");
  }
  for (const [id, source] of Object.entries(sources || {})) {
    if (source.id !== id) errors.push("source key/id mismatch: " + id);
    if (typeof source.doi !== "string" || !source.doi.trim()) errors.push("source " + id + " has no DOI");
    if (typeof source.url !== "string" || !source.url.startsWith("https://doi.org/")) errors.push("source " + id + " has no DOI URL");
    if (typeof source.citation !== "string" || !source.citation.trim()) errors.push("source " + id + " has no citation");
    if (!Number.isSafeInteger(source.sampleSize) || source.sampleSize < 1) errors.push("source " + id + " has invalid sampleSize");
  }
  if (records.some(record => record?.evidenceStatus === "inferred" || record?.evidenceStatus === "illustrative_assumption")) {
    warnings.push("Some records are model inferences or illustrative assumptions, not direct biological measurements.");
  }
  return {
    schema: "digicat-anatomical-evidence-audit-1.0",
    valid: errors.length === 0,
    errors,
    warnings,
    checkedRecords: records.length,
    sourceCount: Object.keys(sources || {}).length,
    biologicalValidation: "not_performed",
    note: "A passing audit checks evidence metadata structure and traceability only; it does not independently validate the cited science."
  };
}
