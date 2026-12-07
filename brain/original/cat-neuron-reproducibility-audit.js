// DIGI-CAT Etap 34: deterministic rerun reproducibility verification.
// Exact agreement checks this software implementation only, not feline biology.

import { runCatNeuronExperiment } from "./cat-neuron-experiment-protocols.js";
import { auditCatNeuronProtocolProvenance } from "./cat-neuron-protocol-provenance-audit.js";

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ":" + canonical(value[key])
    ).join(",") + "}";
  }
  return JSON.stringify(value);
}

function checksum(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function collectDifferences(a, b, path = "$", output = [], limit = 25) {
  if (output.length >= limit) return output;
  if (Object.is(a, b)) return output;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) output.push({ path: path + ".length", expected: a.length, actual: b.length });
    for (let i = 0; i < Math.min(a.length, b.length) && output.length < limit; i++) {
      collectDifferences(a[i], b[i], path + "[" + i + "]", output, limit);
    }
    return output;
  }
  if (a && b && typeof a === "object" && typeof b === "object" &&
      !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (output.length >= limit) break;
      if (!(key in a) || !(key in b)) {
        output.push({ path: path + "." + key, expected: a[key], actual: b[key] });
      } else {
        collectDifferences(a[key], b[key], path + "." + key, output, limit);
      }
    }
    return output;
  }
  output.push({ path, expected: a, actual: b });
  return output;
}

export function verifyCatNeuronExperimentReproducibility(result) {
  const provenance = auditCatNeuronProtocolProvenance(result);
  if (!provenance.valid) {
    return {
      schema: "digicat-neuron-reproducibility-audit-1.0",
      valid: false,
      reproducible: false,
      blocked: true,
      provenance,
      differences: [],
      evidenceStatus: "software_rerun_reproducibility_only",
      biologicalValidation: "not_performed",
      statement: "Rerun was blocked because recorded protocol provenance did not pass."
    };
  }

  const experiment = result.experiment;
  let rerun;
  try {
    rerun = runCatNeuronExperiment(experiment.protocolId, {
      dt: experiment.dt,
      sampleInterval: experiment.sampleInterval,
      plasticity: experiment.plasticityEnabled
    });
  } catch (error) {
    return {
      schema: "digicat-neuron-reproducibility-audit-1.0",
      valid: false,
      reproducible: false,
      blocked: true,
      provenance,
      differences: [{ path: "$rerun", error: String(error?.message || error) }],
      evidenceStatus: "software_rerun_reproducibility_only",
      biologicalValidation: "not_performed",
      statement: "The recorded software run could not be repeated with its declared settings."
    };
  }

  const originalCanonical = canonical(result);
  const rerunCanonical = canonical(rerun);
  const differences = collectDifferences(result, rerun);
  return {
    schema: "digicat-neuron-reproducibility-audit-1.0",
    valid: true,
    reproducible: originalCanonical === rerunCanonical,
    blocked: false,
    manifest: {
      protocolId: experiment.protocolId,
      dt: experiment.dt,
      sampleInterval: experiment.sampleInterval,
      plasticityEnabled: experiment.plasticityEnabled,
      duration: experiment.duration,
      neuronCount: result.softwareModel.neuronCount,
      synapseCount: result.softwareModel.synapseCount
    },
    checksums: {
      algorithm: "fnv1a-32-non-cryptographic",
      original: checksum(originalCanonical),
      rerun: checksum(rerunCanonical)
    },
    differences,
    differenceLimit: 25,
    evidenceStatus: "software_rerun_reproducibility_only",
    biologicalValidation: "not_performed",
    statement: "An exact match demonstrates deterministic repeatability of this software implementation under the recorded settings only. It does not establish feline physiological accuracy, behavior, learning, consciousness, or biological reproducibility."
  };
}
