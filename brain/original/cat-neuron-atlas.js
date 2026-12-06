// Scientific reference atlas for the domestic cat (Felis catus).
// Counts are approximate population estimates, not individually instantiated neurons.
// The 2017 study examined one cat; region-level values must not be treated as species constants.
export const CAT_NEURON_ATLAS = Object.freeze({
  species: "Felis catus",
  totalBrainNeurons: { value: 1_200_000_000, confidence: "approximate", basis: "single-cat measurement reported by Jardim-Messeder et al. (2017)" },
  scale: { neuronsPerVirtualUnit: 1_000_000, note: "One virtual unit represents one million biological neurons; it is an aggregate, not a single simulated cell." },
  regions: Object.freeze({
    cerebral_cortex: {
      label: "Serebral korteks",
      neurons: 250_000_000,
      confidence: "measured_approximate",
      note: "Reported count for the studied cat; includes cortical functional areas."
    },
    cerebellum: {
      label: "Beyincik",
      neurons: 950_000_000,
      confidence: "derived_approximate",
      note: "Estimated from the reported ~3.8:1 cerebellum-to-cerebral-cortex neuron ratio; rounded."
    },
    olfactory_bulb: { label: "Koku soğancığı", neurons: null, confidence: "not_separately_quantified" },
    hippocampus: { label: "Hipokampus", neurons: null, confidence: "not_separately_quantified" },
    amygdala: { label: "Amigdala", neurons: null, confidence: "not_separately_quantified" },
    hypothalamus: { label: "Hipotalamus", neurons: null, confidence: "not_separately_quantified" },
    thalamus: { label: "Talamus", neurons: null, confidence: "not_separately_quantified" },
    basal_ganglia: { label: "Bazal gangliyonlar", neurons: null, confidence: "not_separately_quantified" },
    brainstem: { label: "Beyin sapı", neurons: null, confidence: "not_separately_quantified" }
  }),
  sources: Object.freeze([
    "Jardim-Messeder et al. (2017), Frontiers in Neuroanatomy, DOI: 10.3389/fnana.2017.00118",
    "Connectomes review (2023), domestic cat section; reports approximately 1.2 billion neurons"
  ])
});

export function getVirtualNeuronCount(region) {
  const count = CAT_NEURON_ATLAS.regions[region]?.neurons;
  return Number.isFinite(count) ? Math.round(count / CAT_NEURON_ATLAS.scale.neuronsPerVirtualUnit) : null;
}
