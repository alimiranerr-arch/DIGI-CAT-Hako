// Structural and numerical integrity audit for the reduced feline-inspired neuron network.
// This checks software invariants only; it does not validate biological fidelity or calibration.
const finite = value => typeof value === "number" && Number.isFinite(value);
const inRange = (value, min, max) => finite(value) && value >= min && value <= max;

export function auditCatNeuronNetwork(network) {
  const errors = [];
  const warnings = [
    {
      code: "not_feline_calibrated",
      message: "Membrane, channel, synapse and plasticity parameters are illustrative and have not been fitted to feline measurements."
    },
    {
      code: "reduced_population",
      message: "Simulated cells are computational representatives, not individually simulated biological cat neurons."
    }
  ];
  if (!network || typeof network !== "object") {
    return {
      schema: "digicat-neuron-network-audit-1.0",
      valid: false,
      status: "invalid_input",
      errors: ["network must be an object"],
      warnings,
      summary: null,
      biologicalValidation: "not_performed"
    };
  }

  const neurons = Array.isArray(network.neurons) ? network.neurons : [];
  const synapses = Array.isArray(network.synapses) ? network.synapses : [];
  const eventQueue = Array.isArray(network.eventQueue) ? network.eventQueue : [];
  if (!Array.isArray(network.neurons)) errors.push("network.neurons must be an array");
  if (!Array.isArray(network.synapses)) errors.push("network.synapses must be an array");
  if (!Array.isArray(network.eventQueue)) errors.push("network.eventQueue must be an array");

  const neuronIds = new Set();
  const typeCounts = {};
  const groupCounts = {};
  const neuronNumericFields = ["soma", "dendriteApical", "dendriteBasal", "axon", "m", "h", "n",
    "sodiumCurrent", "potassiumCurrent", "gExc", "gInh", "adaptation", "refractory",
    "rate", "lastSpike"];
  for (const [index, cell] of neurons.entries()) {
    const at = "neurons[" + index + "]";
    if (!cell || typeof cell !== "object") {
      errors.push(at + " must be an object");
      continue;
    }
    if (!Number.isInteger(cell.id) || cell.id < 0 || cell.id >= neurons.length) errors.push(at + ".id is out of range");
    if (neuronIds.has(cell.id)) errors.push(at + ".id is duplicated");
    neuronIds.add(cell.id);
    if (typeof cell.group !== "string" || !cell.group) errors.push(at + ".group is missing");
    else groupCounts[cell.group] = (groupCounts[cell.group] || 0) + 1;
    if (typeof cell.type !== "string" || !cell.type) errors.push(at + ".type is missing");
    else typeCounts[cell.type] = (typeCounts[cell.type] || 0) + 1;
    for (const field of neuronNumericFields) {
      if (!finite(cell[field])) errors.push(at + "." + field + " must be finite");
    }
    for (const field of ["m", "h", "n"]) {
      if (!inRange(cell[field], 0, 1)) errors.push(at + "." + field + " must be in [0, 1]");
    }
    for (const field of ["gExc", "gInh", "adaptation", "refractory", "rate"]) {
      if (finite(cell[field]) && cell[field] < 0) errors.push(at + "." + field + " must be non-negative");
    }
    if (!cell.channelConductance || !finite(cell.channelConductance.sodium) ||
        !finite(cell.channelConductance.potassium) ||
        cell.channelConductance.sodium <= 0 || cell.channelConductance.potassium <= 0) {
      errors.push(at + ".channelConductance must contain positive finite sodium and potassium values");
    }
  }

  const synapseNumericFields = ["weight", "baseWeight", "conductionDelay", "releaseProbability",
    "releaseUtilization", "vesiclePool", "cleft", "released", "reuptaken"];
  for (const [index, synapse] of synapses.entries()) {
    const at = "synapses[" + index + "]";
    if (!synapse || typeof synapse !== "object") {
      errors.push(at + " must be an object");
      continue;
    }
    for (const endpoint of ["source", "target"]) {
      if (!Number.isInteger(synapse[endpoint]) || synapse[endpoint] < 0 || synapse[endpoint] >= neurons.length) {
        errors.push(at + "." + endpoint + " must reference an existing neuron");
      }
    }
    for (const field of synapseNumericFields) {
      if (!finite(synapse[field])) errors.push(at + "." + field + " must be finite");
    }
    if (!inRange(synapse.weight, 0, 0.4)) errors.push(at + ".weight must be in [0, 0.4]");
    if (!inRange(synapse.releaseProbability, 0, 1)) errors.push(at + ".releaseProbability must be in [0, 1]");
    if (!inRange(synapse.releaseUtilization, 0, 1)) errors.push(at + ".releaseUtilization must be in [0, 1]");
    if (!inRange(synapse.vesiclePool, 0, 1)) errors.push(at + ".vesiclePool must be in [0, 1]");
    for (const field of ["baseWeight", "conductionDelay", "cleft", "released", "reuptaken"]) {
      if (finite(synapse[field]) && synapse[field] < 0) errors.push(at + "." + field + " must be non-negative");
    }
    if (typeof synapse.inhibitory !== "boolean") errors.push(at + ".inhibitory must be boolean");
    else if (synapse.inhibitory && (synapse.transmitter !== "GABA" || synapse.receptor !== "GABA_A")) {
      errors.push(at + " inhibitory transmitter/receptor metadata is inconsistent");
    } else if (!synapse.inhibitory && (synapse.transmitter !== "glutamate" || synapse.receptor !== "AMPA_NMDA")) {
      errors.push(at + " excitatory transmitter/receptor metadata is inconsistent");
    }
  }

  for (const [index, event] of eventQueue.entries()) {
    const at = "eventQueue[" + index + "]";
    if (!event || typeof event !== "object") {
      errors.push(at + " must be an object");
      continue;
    }
    if (!finite(event.due)) errors.push(at + ".due must be finite");
    if (!Number.isInteger(event.synapse) || event.synapse < 0 || event.synapse >= synapses.length) {
      errors.push(at + ".synapse must reference an existing synapse");
    }
  }

  if (!finite(network.time) || network.time < 0) errors.push("network.time must be finite and non-negative");
  if (!Number.isInteger(network.totalSpikes) || network.totalSpikes < 0) errors.push("network.totalSpikes must be a non-negative integer");

  const valid = errors.length === 0;
  return {
    schema: "digicat-neuron-network-audit-1.0",
    valid,
    status: valid ? "structurally_valid_with_limitations" : "needs_review",
    errors,
    warnings,
    summary: {
      neurons: neurons.length,
      synapses: synapses.length,
      queuedEvents: eventQueue.length,
      totalSpikes: Number.isInteger(network.totalSpikes) ? network.totalSpikes : null,
      neuronTypes: typeCounts,
      groups: groupCounts
    },
    biologicalValidation: "not_performed",
    parameterCalibration: "not_available",
    note: "A passing audit confirms only the checked software invariants. It does not establish feline biological accuracy."
  };
}
