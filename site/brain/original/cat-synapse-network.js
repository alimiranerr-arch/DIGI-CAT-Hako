// Sparse, deterministic region-to-region signaling network for DIGI-CAT.
// This is a compact computational model, not a literal map of feline synapses.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
export const CAT_SYNAPSE_MAP = Object.freeze([
  ["visual_cortex","thalamus",.42,"excitatory"],
  ["auditory_cortex","thalamus",.38,"excitatory"],
  ["somatosensory_cortex","thalamus",.4,"excitatory"],
  ["thalamus","prefrontal_cortex",.34,"excitatory"],
  ["thalamus","amygdala",.22,"excitatory"],
  ["olfactory_bulb","amygdala",.3,"excitatory"],
  ["olfactory_bulb","hippocampus",.25,"excitatory"],
  ["prefrontal_cortex","hippocampus",.2,"excitatory"],
  ["hippocampus","prefrontal_cortex",.3,"excitatory"],
  ["amygdala","hypothalamus",.28,"excitatory"],
  ["hypothalamus","brainstem",.3,"excitatory"],
  ["prefrontal_cortex","basal_ganglia",.36,"excitatory"],
  ["amygdala","basal_ganglia",.16,"excitatory"],
  ["basal_ganglia","motor_cortex",.42,"excitatory"],
  ["motor_cortex","cerebellum",.35,"excitatory"],
  ["cerebellum","motor_cortex",.18,"inhibitory"],
  ["prefrontal_cortex","amygdala",.14,"inhibitory"],
  ["brainstem","prefrontal_cortex",.12,"inhibitory"]
].map(([from,to,weight,type])=>Object.freeze({
  from,to,weight,type,
  // This coefficient is a simulation gain, not a measured biological connection strength.
  weightMeaning:"simulation_gain_not_measured_connection_strength",
  evidenceStatus:"computational_proxy_unvalidated",
  catlasMapping:"not_assigned",
  sourceIds:Object.freeze([]),
  interpretation:"Hypothesized software signal-routing edge; no parcel-specific feline endpoint or synaptic measurement is asserted."
}))); 

export class CatSynapseNetwork {
  constructor(){
    this.nodes=[...new Set(CAT_SYNAPSE_MAP.flatMap(edge=>[edge.from,edge.to]))];
    this.activity=Object.fromEntries(this.nodes.map(node=>[node,0]));
    this.lastSignals=Object.fromEntries(this.nodes.map(node=>[node,0]));
    this.totalSignals=0;
  }
  step(regionInputs={},dt=.016){
    const delta=clamp(dt,0,.1);
    const next={};
    for(const node of this.nodes){
      const incoming=CAT_SYNAPSE_MAP.filter(edge=>edge.to===node);
      let excitation=0,inhibition=0;
      for(const edge of incoming){
        const signal=this.activity[edge.from]*edge.weight;
        if(edge.type==="inhibitory")inhibition+=signal;else excitation+=signal;
      }
      const external=clamp(regionInputs[node]||0);
      const target=clamp(external*.72+excitation-inhibition);
      const blend=1-Math.exp(-delta*8);
      next[node]=clamp(this.activity[node]+(target-this.activity[node])*blend);
    }
    this.activity=next;
    this.lastSignals={...next};
    this.totalSignals+=CAT_SYNAPSE_MAP.length;
    return {...next};
  }
  snapshot(){
    return {nodes:this.nodes.length,synapses:CAT_SYNAPSE_MAP.length,
      excitatory:CAT_SYNAPSE_MAP.filter(edge=>edge.type==="excitatory").length,
      inhibitory:CAT_SYNAPSE_MAP.filter(edge=>edge.type==="inhibitory").length,
      activity:{...this.activity},totalSignals:this.totalSignals};
  }
}
