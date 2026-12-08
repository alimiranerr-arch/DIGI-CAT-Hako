// Etap 59: source-backed anatomical descriptions of feline white-matter pathways.
// Endpoints are paraphrased from Johnson et al. (2020); they are not synaptic or directional claims.
// DTI/tractography is a macroscopic structural proxy, not proof of axonal direction or function.

export const CAT_REGION_ENDPOINT_EVIDENCE_SOURCE = Object.freeze({
  id: "johnson_2020_feline_dti",
  citation: "Johnson et al. (2020), Stereotaxic Diffusion Tensor Imaging White Matter Atlas for the in vivo Domestic Feline Brain",
  doi: "10.3389/fnana.2020.00001",
  url: "https://doi.org/10.3389/fnana.2020.00001",
  species: "Felis catus",
  sampleSize: 8,
  modality: "in-vivo 3T diffusion tensor MRI and deterministic tractography",
  connectome: Object.freeze({
    constructed: true,
    nodeCount: 151,
    atlas: "CATLAS",
    method: "2-million-streamline tractogram with SIFT2 streamline weights",
    scope: "macroscopic structural connectivity; not individual synapses or causal signal flow"
  }),
  limitations: Object.freeze([
    "Tractography reconstructs likely macroscopic white-matter trajectories; it does not directly image individual axons or synapses.",
    "The tract descriptions below preserve the anatomical wording and granularity of the article.",
    "A tract description is not a directed neural signal-flow measurement.",
    "The article's 151 connectome regions must not be silently equated with the separate 71-area CATLAS summary or the repository's 155-label text file."
  ])
});

const freezeRecord = (record) => Object.freeze({
  ...record,
  endpointRegions: Object.freeze([...record.endpointRegions]),
  intermediateStructures: Object.freeze([...record.intermediateStructures]),
  sourceIds: Object.freeze([...record.sourceIds])
});

export const CAT_REGION_ENDPOINT_EVIDENCE = Object.freeze([
  freezeRecord({
    id: "endpoint_slf",
    tractId: "superior_longitudinal_fasciculus",
    label: "Superior longitudinal fasciculus",
    endpointRegions: ["perisylvian_cortex"],
    intermediateStructures: [],
    relationship: "short_and_long_association_fibers_within_perisylvian_cortex",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes short and long fibers forming connections within the perisylvian cortex; it does not name a unique pair of cortical parcels."
  }),
  freezeRecord({
    id: "endpoint_ilf",
    tractId: "inferior_longitudinal_fasciculus",
    label: "Inferior longitudinal fasciculus",
    endpointRegions: ["occipital_extrastriate_cortex", "temporal_pole_middle_and_inferior_gyri"],
    intermediateStructures: [],
    relationship: "connects_named_occipital_and_temporal_regions",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article names occipital extrastriate cortex and temporal pole, middle and inferior gyri; no finer CATLAS parcel pairing is asserted here."
  }),
  freezeRecord({
    id: "endpoint_uncinate",
    tractId: "uncinate",
    label: "Uncinate fasciculus",
    endpointRegions: ["rostral_temporal_lobe", "orbitofrontal_cortex"],
    intermediateStructures: [],
    relationship: "connects_named_temporal_and_orbitofrontal_regions",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes a connection between the rostral temporal lobe and orbitofrontal cortex."
  }),
  freezeRecord({
    id: "endpoint_cingulum",
    tractId: "cingulum",
    label: "Cingulum",
    endpointRegions: ["frontal_lobe", "parietal_lobe", "occipital_lobe", "temporal_lobe"],
    intermediateStructures: ["cingulate_gyrus"],
    relationship: "distributed_association_fibers_within_cingulate_gyrus",
    endpointResolution: "distributed_path_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes fibers connecting these lobes within the cingulate gyrus; this is not expanded into every possible pairwise edge."
  }),
  freezeRecord({
    id: "endpoint_corpus_callosum",
    tractId: "corpus_callosum",
    label: "Corpus callosum",
    endpointRegions: ["homologous_cortical_areas_left_hemisphere", "homologous_cortical_areas_right_hemisphere"],
    intermediateStructures: ["corpus_callosum"],
    relationship: "interhemispheric_homotopic_cortical_connectivity",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes connections between homologous cortical areas in the two hemispheres; lobar details are not converted into individual parcel edges."
  }),
  freezeRecord({
    id: "endpoint_fornix",
    tractId: "fornix",
    label: "Fornix",
    endpointRegions: ["mammillary_bodies", "hippocampus"],
    intermediateStructures: ["fornix_body_and_crura"],
    relationship: "connects_named_limbic_structures",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article explicitly describes the fornix as connecting the mammillary bodies and hippocampus."
  }),
  freezeRecord({
    id: "endpoint_corona_radiata",
    tractId: "corona_radiata",
    label: "Corona radiata",
    endpointRegions: ["thalamus", "cerebral_cortex"],
    intermediateStructures: ["internal_capsule"],
    relationship: "ascending_projection_fibers",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes fibers ascending from the thalamus to the cerebral cortex; this registry does not specify cortical parcel targets."
  }),
  freezeRecord({
    id: "endpoint_corticospinal",
    tractId: "corticospinal_tract",
    label: "Corticospinal tract",
    endpointRegions: ["frontoparietal_cortex", "spinal_cord"],
    intermediateStructures: ["internal_capsule", "ventral_brainstem"],
    relationship: "extends_between_cortical_and_spinal_regions",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes the pathway between frontoparietal cortex and spinal cord; the listed intermediate structures reflect its ROI description."
  }),
  freezeRecord({
    id: "endpoint_cerebellar_thalamocortical",
    tractId: "cerebellar_tracts",
    label: "Cerebellar thalamocortical tract",
    endpointRegions: ["cerebellum", "cerebral_cortex"],
    intermediateStructures: ["superior_cerebellar_peduncle", "red_nucleus", "thalamus"],
    relationship: "described_efferent_cerebellar_pathway",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes this named cerebellar pathway through the superior peduncle, red nucleus and thalamus to cerebral cortex."
  }),
  freezeRecord({
    id: "endpoint_dorsal_spinocerebellar",
    tractId: "cerebellar_tracts",
    label: "Dorsal spinal-cerebellar tract",
    endpointRegions: ["spinal_cord", "cerebellum"],
    intermediateStructures: ["inferior_cerebellar_peduncle", "caudal_brainstem"],
    relationship: "described_afferent_cerebellar_pathway",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes this pathway from spinal cord through the inferior cerebellar peduncle."
  }),
  freezeRecord({
    id: "endpoint_ventral_spinocerebellar",
    tractId: "cerebellar_tracts",
    label: "Ventral spinal-cerebellar tract",
    endpointRegions: ["ventral_spinal_cord", "ipsilateral_cerebellum"],
    intermediateStructures: ["superior_cerebellar_peduncle"],
    relationship: "described_spinal_to_cerebellar_pathway",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes this pathway from ventral spinal cord into the superior peduncle and ipsilateral cerebellum."
  }),
  freezeRecord({
    id: "endpoint_pontocerebellar",
    tractId: "cerebellar_tracts",
    label: "Pontocerebellar tract",
    endpointRegions: ["pons", "cerebellum"],
    intermediateStructures: ["middle_cerebellar_peduncles", "ventrolateral_mesencephalon"],
    relationship: "described_afferent_and_efferent_fiber_system",
    endpointResolution: "regional_description",
    evidenceStatus: "source_described_tract",
    sourceIds: ["johnson_2020_feline_dti"],
    scope: "The article describes afferent and efferent fibers and their course near the pons; no single direction is imposed."
  })
]);

export function getRegionEndpointEvidenceForTract(tractId, records = CAT_REGION_ENDPOINT_EVIDENCE) {
  return records.filter((record) => record.tractId === tractId);
}

export function auditCatRegionEndpointEvidence(
  records = CAT_REGION_ENDPOINT_EVIDENCE,
  source = CAT_REGION_ENDPOINT_EVIDENCE_SOURCE
) {
  const errors = [];
  const ids = new Set();
  if (!Array.isArray(records)) {
    return {
      schema: "digicat-region-endpoint-evidence-audit-1.0",
      valid: false,
      errors: ["records must be an array"],
      checkedRecords: 0,
      biologicalValidation: "not_performed"
    };
  }
  for (const [index, record] of records.entries()) {
    if (!record || typeof record !== "object") {
      errors.push("records[" + index + "] must be an object");
      continue;
    }
    if (typeof record.id !== "string" || !record.id.trim()) errors.push("records[" + index + "].id is required");
    else if (ids.has(record.id)) errors.push("duplicate endpoint evidence id: " + record.id);
    else ids.add(record.id);
    if (typeof record.tractId !== "string" || !record.tractId.trim()) errors.push("records[" + index + "].tractId is required");
    if (typeof record.label !== "string" || !record.label.trim()) errors.push("records[" + index + "].label is required");
    if (!Array.isArray(record.endpointRegions) || record.endpointRegions.length < 1 ||
        record.endpointRegions.some((region) => typeof region !== "string" || !region.trim())) {
      errors.push("records[" + index + "].endpointRegions must contain non-empty region descriptions");
    }
    if (!Array.isArray(record.intermediateStructures) ||
        record.intermediateStructures.some((region) => typeof region !== "string" || !region.trim())) {
      errors.push("records[" + index + "].intermediateStructures must be an array of region descriptions");
    }
    if (typeof record.relationship !== "string" || !record.relationship.trim()) errors.push("records[" + index + "].relationship is required");
    if (!["regional_description", "distributed_path_description"].includes(record.endpointResolution)) {
      errors.push("records[" + index + "] has unsupported endpointResolution");
    }
    if (record.evidenceStatus !== "source_described_tract") errors.push("records[" + index + "] must be source_described_tract");
    if (!Array.isArray(record.sourceIds) || record.sourceIds.length === 0 ||
        record.sourceIds.some((id) => id !== source?.id)) {
      errors.push("records[" + index + "] must cite the registered feline DTI source");
    }
    if (typeof record.scope !== "string" || !record.scope.trim()) errors.push("records[" + index + "].scope is required");
    if ("direction" in record || "directionality" in record || "connectionStrength" in record || "synapseCount" in record) {
      errors.push("direction, connection strength and synapse counts are not supported by this endpoint-description registry");
    }
  }
  return {
    schema: "digicat-region-endpoint-evidence-audit-1.0",
    valid: errors.length === 0,
    errors,
    checkedRecords: records.length,
    uniqueTracts: [...new Set(records.map((record) => record?.tractId).filter(Boolean))].length,
    sourceConnectomeNodeCount: source?.connectome?.nodeCount ?? null,
    endpointDescriptions: records.length,
    biologicalValidation: "source_registry_integrity_only",
    note: "A passing audit verifies the structure and source link of article-derived tract descriptions; it does not validate synapses, causal signal flow, individual parcel edges or biological function."
  };
}
