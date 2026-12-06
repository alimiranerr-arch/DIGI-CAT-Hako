// Source-tracked anatomical reference for the domestic cat (Felis catus).
// This is metadata for a biologically grounded atlas, not a voxel/mesh atlas.
// Never invent stereotaxic coordinates or individual connections when source data is absent.

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export const CAT_ANATOMY_REFERENCE = deepFreeze({
  species: "Felis catus",
  atlasVersion: "feline-anatomy-reference-1.0",
  status: "source_tracked_foundation",
  corticalAtlas: {
    name: "Catlas",
    mappedAreaCount: 71,
    tissue: "cerebral_cortex_gray_matter",
    subjects: 8,
    modality: "7T structural T1-weighted MRI",
    source: "Stolzberg et al. (2017), Journal of Comparative Neurology",
    doi: "10.1002/cne.24271",
    pubmed: "28653335",
    coordinateDataIncluded: false,
    note: "The 71 areas belong to the cerebral cortex only. Their individual names, boundaries and coordinates must be imported from the original atlas files before rendering them as precise 3D parcels."
  },
  whiteMatterAtlas: {
    name: "Stereotaxic DTI White Matter Atlas",
    subjects: 8,
    modality: "in-vivo diffusion tensor MRI / deterministic tractography",
    source: "Johnson et al. (2020), Frontiers in Neuroanatomy",
    doi: "10.3389/fnana.2020.00001",
    pubmed: "32116572",
    repository: "https://ecommons.cornell.edu/handle/1813/58775.2",
    tracts: Object.freeze([
      { id: "corpus_callosum", label: "Korpus kallozum", class: "commissural" },
      { id: "fornix", label: "Forniks", class: "association_or_limbic" },
      { id: "cingulum", label: "Singulum", class: "association" },
      { id: "uncinate", label: "Unsinat fasikül", class: "association" },
      { id: "corona_radiata", label: "Korona radiata", class: "projection" },
      { id: "corticospinal_tract", label: "Kortikospinal yol", class: "projection" },
      { id: "inferior_longitudinal_fasciculus", label: "İnferior longitudinal fasikül", class: "association" },
      { id: "superior_longitudinal_fasciculus", label: "Süperior longitudinal fasikül", class: "association" },
      { id: "cerebellar_tracts", label: "Beyincik yolları", class: "cerebellar" }
    ]),
    note: "DTI tractography describes macroscopic white-matter pathways. It does not reveal every axon, synapse or direction of information flow."
  },
  clinicalMriReference: {
    name: "Normal feline brain: clinical anatomy using MRI",
    subjects: 12,
    modality: "1.5T T1 MRI",
    selectedSections: 14,
    planes: ["transverse", "dorsal", "median", "sagittal"],
    source: "Mogicato et al. (2012), Anatomia Histologia Embryologia",
    doi: "10.1111/j.1439-0264.2011.01106.x",
    pubmed: "21919951",
    note: "Provides labelled clinical anatomical sections, not a complete high-resolution 3D cortical parcellation."
  },
  macroRegions: [
    { id: "cerebrum", label: "Büyük beyin", group: "forebrain", evidence: "feline_mri_atlas" },
    { id: "cerebral_cortex", label: "Serebral korteks", group: "forebrain", evidence: "feline_catlas_71_areas" },
    { id: "thalamus", label: "Talamus", group: "diencephalon", evidence: "feline_mri_anatomy" },
    { id: "hypothalamus", label: "Hipotalamus", group: "diencephalon", evidence: "feline_mri_anatomy" },
    { id: "hippocampus", label: "Hipokampus", group: "telencephalon", evidence: "feline_neuron_count_and_mri" },
    { id: "amygdala", label: "Amigdala", group: "telencephalon", evidence: "feline_mri_anatomy" },
    { id: "basal_ganglia", label: "Bazal gangliyonlar", group: "telencephalon", evidence: "feline_mri_anatomy" },
    { id: "midbrain", label: "Orta beyin", group: "brainstem", evidence: "feline_mri_anatomy" },
    { id: "pons", label: "Pons", group: "brainstem", evidence: "feline_mri_anatomy" },
    { id: "medulla", label: "Omurilik soğanı", group: "brainstem", evidence: "feline_mri_anatomy" },
    { id: "cerebellum", label: "Beyincik", group: "hindbrain", evidence: "feline_neuron_count_and_mri" },
    { id: "olfactory_bulb", label: "Koku soğancığı", group: "olfactory_system", evidence: "general_feline_anatomy_count_unavailable" },
    { id: "spinal_cord", label: "Omurilik", group: "central_nervous_system", evidence: "general_feline_anatomy" }
  ],
  provenanceRules: [
    "A source sample size is not a universal biological constant.",
    "Cortical area count must never be presented as the total number of brain regions.",
    "Do not assign 3D coordinates until the source atlas coordinate/template files are imported.",
    "Do not infer individual synapses from DTI white-matter tractography.",
    "Unknown feline-specific measurements remain null or explicitly unmeasured."
  ]
});
