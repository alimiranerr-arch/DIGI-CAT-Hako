// Evidence-linked feline cortical firing-pattern reference for DIGI-CAT.
// This catalog records published observations; it does NOT calibrate the current
// simplified neuron simulator or imply that every cortical region has identical cells.

export const FELINE_CORTICAL_FIRING_REFERENCE = Object.freeze({
  schema: "digicat-feline-cortical-firing-reference-1.0",
  species: "Felis catus",
  scope: "published electrophysiological observations from selected cat cortical areas",
  calibrationStatus: "reference_only_not_parameter_fitted",
  classes: Object.freeze({
    regular_spiking: Object.freeze({
      label: "Regular-spiking (RS)",
      observedIn: ["primary_visual_cortex", "association_cortex", "motor_cortex"],
      description: "Repeated action potentials with spike-frequency adaptation; morphology varies by cortical layer and study.",
      evidence: "direct_feline_electrophysiology",
      sources: ["12626627", "8395586", "8783228"]
    }),
    fast_spiking: Object.freeze({
      label: "Fast-spiking (FS)",
      observedIn: ["primary_visual_cortex", "motor_cortex"],
      description: "Brief action potentials and little or no spike-frequency adaptation; commonly non-pyramidal inhibitory interneurons in the cited cortical studies.",
      evidence: "direct_feline_electrophysiology",
      sources: ["12626627", "8783228"]
    }),
    intrinsic_bursting: Object.freeze({
      label: "Intrinsic-bursting (IB)",
      observedIn: ["primary_visual_cortex", "association_cortex"],
      description: "A burst near the beginning of depolarizing input followed by tonic firing in the reported preparations.",
      evidence: "direct_feline_electrophysiology",
      sources: ["12626627", "8395586"]
    }),
    chattering: Object.freeze({
      label: "Chattering (CH)",
      observedIn: ["primary_visual_cortex"],
      description: "Repetitive high-frequency bursts reported in cat primary visual cortex; do not generalize this observation to every brain region.",
      evidence: "direct_feline_electrophysiology",
      sources: ["12626627"]
    }),
    narrow_spiking_pyramidal: Object.freeze({
      label: "Narrow-spiking pyramidal pattern",
      observedIn: ["motor_cortex"],
      description: "A narrow-spike firing pattern associated with large layer-V pyramidal cells in one cat motor-cortex study; demonstrates that spike width alone does not identify an interneuron.",
      evidence: "direct_feline_electrophysiology",
      sources: ["8783228"]
    })
  }),
  sources: Object.freeze({
    "12626627": Object.freeze({
      citation: "Electrophysiological classes of cat primary visual cortical neurons in vivo as revealed by quantitative analyses (2003)",
      doi: "10.1016/S0165-0173(02)00219-3",
      url: "https://pubmed.ncbi.nlm.nih.gov/12626627/",
      area: "cat primary visual cortex"
    }),
    "8395586": Object.freeze({
      citation: "Electrophysiology of cat association cortical cells in vivo: intrinsic properties and synaptic responses (1993)",
      doi: "10.1152/jn.1993.70.1.418",
      url: "https://pubmed.ncbi.nlm.nih.gov/8395586/",
      area: "cat association cortical areas 5 and 7"
    }),
    "8783228": Object.freeze({
      citation: "Electrophysiological and morphological properties of pyramidal and nonpyramidal neurons in the cat motor cortex in vitro (1996)",
      doi: "10.1016/0306-4522(96)00009-7",
      url: "https://pubmed.ncbi.nlm.nih.gov/8783228/",
      area: "cat motor cortex"
    })
  }),
  interpretationLimits: Object.freeze([
    "These classes are observations from specific feline cortical areas and experimental preparations, not a complete whole-brain cell census.",
    "Firing-pattern labels are not interchangeable with neurotransmitter identity or morphology.",
    "The current DIGI-CAT neuron parameter values are illustrative and have not been fitted to these papers.",
    "Do not assign a class to an atlas region unless region-specific evidence supports that mapping.",
    "This reference does not establish biological fidelity, consciousness, emotion, or behavior."
  ])
});

export function getFelineFiringClass(classId) {
  return FELINE_CORTICAL_FIRING_REFERENCE.classes[classId] || null;
}

export function auditFelineFiringReference(reference = FELINE_CORTICAL_FIRING_REFERENCE) {
  const errors = [];
  if (!reference || reference.schema !== "digicat-feline-cortical-firing-reference-1.0") {
    errors.push("unsupported or missing reference schema");
  }
  if (reference?.species !== "Felis catus") errors.push("species must be Felis catus");
  if (!reference?.classes || typeof reference.classes !== "object") errors.push("classes must be an object");
  if (!reference?.sources || typeof reference.sources !== "object") errors.push("sources must be an object");
  for (const [id, item] of Object.entries(reference?.classes || {})) {
    if (!item.label || !Array.isArray(item.observedIn) || item.observedIn.length === 0) {
      errors.push("class " + id + " must have a label and at least one observed area");
    }
    if (!Array.isArray(item.sources) || item.sources.length === 0) {
      errors.push("class " + id + " must cite at least one source");
    } else {
      for (const sourceId of item.sources) {
        if (!reference.sources?.[sourceId]) errors.push("class " + id + " references unknown source " + sourceId);
      }
    }
    if (item.evidence !== "direct_feline_electrophysiology") {
      errors.push("class " + id + " has unsupported evidence level");
    }
  }
  return {
    schema: "digicat-feline-firing-reference-audit-1.0",
    valid: errors.length === 0,
    errors,
    classCount: Object.keys(reference?.classes || {}).length,
    sourceCount: Object.keys(reference?.sources || {}).length,
    calibrationStatus: reference?.calibrationStatus || "unknown",
    biologicalValidation: "reference_integrity_only"
  };
}
