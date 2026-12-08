// Quantitative neuron atlas for one studied domestic cat (Felis catus).
// Source: Jardim-Messeder et al. (2017), Table 1, DOI 10.3389/fnana.2017.00118.
// Counts are estimates from one specimen, not universal constants for every cat.
export const CAT_NEURON_ATLAS = Object.freeze({
  species: "Felis catus",
  sampleSize: 1,
  totalBrainNeurons: { value: 1_215_210_000, confidence: "measured_estimate", note: "Whole brain, excluding olfactory bulb; both hemispheres." },
  scale: { neuronsPerVirtualUnit: 1_000_000, note: "One virtual unit represents one million biological neurons; it is an aggregate, not one individually simulated cell." },
  regions: Object.freeze({
    cerebral_cortex: {
      label: "Serebral korteks (hipokampus hariç)",
      neurons: 241_780_000,
      confidence: "derived_from_measured_estimates",
      note: "249.83 million for cortex plus hippocampus, minus 8.05 million hippocampus."
    },
    hippocampus: {
      label: "Hipokampus",
      neurons: 8_050_000,
      confidence: "measured_estimate",
      note: "Reported separately in Table 1."
    },
    cerebellum: {
      label: "Beyincik",
      neurons: 942_900_000,
      confidence: "measured_estimate",
      note: "Reported separately in Table 1."
    },
    rest_of_brain: {
      label: "Diğer beyin bölümleri (toplu)",
      neurons: 22_470_000,
      confidence: "measured_estimate",
      note: "Combined diencephalon, striatum/basal ganglia, midbrain, pons and medulla; the paper does not give separate counts for each."
    },
    olfactory_bulb: {
      label: "Koku soğancığı",
      neurons: null,
      confidence: "not_measured_in_cat_sample",
      note: "The olfactory bulb was not available for this cat in the study."
    },
    thalamus: { label: "Talamus", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" },
    hypothalamus: { label: "Hipotalamus", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" },
    basal_ganglia: { label: "Bazal gangliyonlar", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" },
    midbrain: { label: "Orta beyin", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" },
    pons: { label: "Pons", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" },
    medulla: { label: "Omurilik soğanı", neurons: null, confidence: "included_in_rest_of_brain_no_separate_count" }
  }),
  sources: Object.freeze([
    "Jardim-Messeder et al. (2017), Frontiers in Neuroanatomy, Table 1, DOI: 10.3389/fnana.2017.00118"
  ])
});

export function getVirtualNeuronCount(region) {
  const count = CAT_NEURON_ATLAS.regions[region]?.neurons;
  // Use ceiling so the aggregate representation never drops a fractional remainder.\n  return Number.isFinite(count) ? Math.ceil(count / CAT_NEURON_ATLAS.scale.neuronsPerVirtualUnit) : null;
}
