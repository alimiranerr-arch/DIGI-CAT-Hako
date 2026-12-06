// DIGI-CAT conductance-based, multi-compartment neuron population model.
// A compact computational abstraction; not a literal reconstruction of feline neurons.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
const GROUPS=["eat","play","rest","explore"];
const N_PER_GROUP=24;
const REST=-65;
const THRESHOLD=-50;

export class CatBiophysicalNeuronNetwork {
  constructor(options={}) {
    this.neurons=[];
    this.byGroup={};
    this.synapses=[];
    this.time=0;
    this.last={};
    this.totalSpikes=0;
    this.plasticity=options.plasticity!==false;
    for(const group of GROUPS) {
      this.byGroup[group]=[];
      for(let i=0;i<N_PER_GROUP;i++) {
        const cell={id:this.neurons.length,group,index:i,
          soma:REST,dendriteApical:REST,dendriteBasal:REST,axon:REST,
          gExc:0,gInh:0,adaptation:0,refractory:0,
          spikes:0,stepSpikeCount:0,rate:0,preTrace:0,postTrace:0,lastSpike:-1e9};
        this.neurons.push(cell);this.byGroup[group].push(cell);
      }
    }
    // Sparse deterministic recurrent and cross-population connections.
    for(let source=0;source<this.neurons.length;source++) {
      const from=this.neurons[source];
      for(let k=0;k<5;k++) {
        const target=(source*7+k*19+11)%this.neurons.length;
        if(target===source)continue;
        const inhibitory=(from.index%6===0);
        this.synapses.push({source,target,weight:inhibitory?.16:.12,
          baseWeight:inhibitory?.16:.12,inhibitory,pre:0,post:0});
      }
    }
    this.last=this.snapshot();
  }
  step(dt,drives={},reward=0) {
    const delta=clamp(dt,0,.1);
    if(delta===0)return this.snapshot();
    const steps=Math.max(1,Math.ceil(delta/.0025));
    const h=delta/steps;
    const external=Object.fromEntries(GROUPS.map(g=>[g,clamp(drives[g])]));
    for(const cell of this.neurons)cell.stepSpikeCount=0;
    const incoming=Array(this.neurons.length).fill(0);
    const incomingInh=Array(this.neurons.length).fill(0);
    let firedThisStep=0;
    for(let sub=0;sub<steps;sub++) {
      incoming.fill(0);incomingInh.fill(0);
      for(const syn of this.synapses) {
        const source=this.neurons[syn.source];
        if(source.spikesThisSubstep) {
          if(syn.inhibitory)incomingInh[syn.target]+=syn.weight;
          else incoming[syn.target]+=syn.weight;
        }
      }
      for(const cell of this.neurons) {
        const drive=external[cell.group];
        cell.dendriteApical+=(REST+drive*24-cell.dendriteApical)*(h/.018);
        cell.dendriteBasal+=(REST+drive*15-cell.dendriteBasal)*(h/.012);
        cell.gExc=Math.max(0,cell.gExc*Math.exp(-h/.006)+incoming[cell.id]+drive*.018);
        cell.gInh=Math.max(0,cell.gInh*Math.exp(-h/.010)+incomingInh[cell.id]);
        cell.adaptation*=Math.exp(-h/.15);
        cell.refractory=Math.max(0,cell.refractory-h);
        const dendriticCurrent=(cell.dendriteApical-REST)*.18+(cell.dendriteBasal-REST)*.12;
        const synapticCurrent=cell.gExc*(0-cell.soma)+cell.gInh*(-75-cell.soma);
        const leak=-(cell.soma-REST);
        const injected=drive*13+dendriticCurrent*.12+synapticCurrent*.08-cell.adaptation;
        cell.spikesThisSubstep=false;
        if(cell.refractory<=0) {
          cell.soma+=h*(leak+injected)/.020;
          if(cell.soma>=THRESHOLD+cell.adaptation*2.2) {
            cell.spikes++;cell.stepSpikeCount++;this.totalSpikes++;firedThisStep++;cell.spikesThisSubstep=true;
            cell.lastSpike=this.time+sub*h;
            cell.soma=-68;cell.axon=25;cell.refractory=.002;
            cell.adaptation=Math.min(8,cell.adaptation+.8);
            cell.postTrace+=1;
          }
        } else {
          cell.soma=-68;
          cell.axon*=Math.exp(-h/.0015);
        }
        cell.preTrace*=Math.exp(-h/.020);
        cell.postTrace*=Math.exp(-h/.020);
        cell.rate=cell.rate*.96+(cell.spikesThisSubstep?40:0)*.04;
      }
      if(this.plasticity) {
        const r=clamp(reward,-1,1);
        for(const syn of this.synapses) {
          const pre=this.neurons[syn.source],post=this.neurons[syn.target];
          if(pre.spikesThisSubstep) {
            syn.weight=clamp(syn.weight+(post.postTrace>0?-.0004*post.postTrace:0)+r*.00002,0,.4);
            pre.preTrace+=1;
          }
          if(post.spikesThisSubstep) {
            syn.weight=clamp(syn.weight+(pre.preTrace>0?.0005*pre.preTrace:0)+r*.00002,0,.4);
          }
        }
      }
    }
    this.time+=delta;
    const groups={};
    for(const group of GROUPS) {
      const cells=this.byGroup[group];
      const spikes=cells.reduce((sum,c)=>sum+c.stepSpikeCount,0);
      const meanVoltage=cells.reduce((sum,c)=>sum+c.soma,0)/cells.length;
      const meanAdaptation=cells.reduce((sum,c)=>sum+c.adaptation,0)/cells.length;
      groups[group]={cells:cells.length,meanVoltage:Number(meanVoltage.toFixed(3)),
        meanAdaptation:Number(meanAdaptation.toFixed(3)),spikeCount:spikes,
        meanRate:Number((cells.reduce((sum,c)=>sum+c.rate,0)/cells.length).toFixed(3)),
        drive:external[group]};
    }
    this.last={time:this.time,totalNeurons:this.neurons.length,totalSynapses:this.synapses.length,
      spikesThisStep:firedThisStep,totalSpikes:this.totalSpikes,groups,
      model:"conductance-based multi-compartment adaptive spiking population",
      caveat:"Reduced computational neuron model; not a full Hodgkin-Huxley ion-channel model or biological cell count."};
    return this.snapshot();
  }
  snapshot() {
    return {time:this.time,totalNeurons:this.neurons.length,totalSynapses:this.synapses.length,
      totalSpikes:this.totalSpikes,groups:this.last.groups||{},model:this.last.model||"conductance-based multi-compartment adaptive spiking population",
      plasticity:this.plasticity,meanSynapticWeight:this.synapses.length?
        Number((this.synapses.reduce((sum,s)=>sum+s.weight,0)/this.synapses.length).toFixed(5)):0,
      caveat:"A reduced model of soma, apical/basal dendrites, axon, excitatory/inhibitory conductance, refractory period, adaptation and pair-based plasticity; not a literal cat connectome."};
  }
  exportState() {
    return {version:1,time:this.time,totalSpikes:this.totalSpikes,
      weights:this.synapses.map(s=>s.weight)};
  }
}
