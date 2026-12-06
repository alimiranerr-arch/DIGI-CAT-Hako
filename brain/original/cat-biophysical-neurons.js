// DIGI-CAT: reduced conductance-based, multi-compartment neuron population.
// HH-inspired channel gates and synaptic transmission proxies; not a calibrated feline cell model.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
export const nmdaVoltageBlock=(voltage)=>1/(1+.28*Math.exp(-.062*voltage));
export function applySynapticPlasticity(syn,{preSpike=false,postSpike=false,reward=0,dt=.0025}={}){
  if(preSpike){syn.weight=clamp(syn.weight-.0018*syn.postTrace,0,.4);syn.preTrace+=1;syn.calciumTrace+=.12;}
  if(postSpike){syn.weight=clamp(syn.weight+.0022*syn.preTrace,0,.4);syn.postTrace+=1;syn.calciumTrace+=.16;}
  syn.eligibility=clamp(syn.eligibility+syn.calciumTrace*dt,0,2);
  const r=clamp(reward,-1,1);
  if(r!==0&&syn.eligibility>0){syn.weight=clamp(syn.weight+r*.00008*syn.eligibility,0,.4);syn.eligibility*=.995;}
  return syn.weight;
}
const GROUPS=["eat","play","rest","explore"],N_PER_GROUP=24,REST=-65,THRESHOLD=-50;
const sigmoid=(v,mid,slope)=>1/(1+Math.exp(Math.max(-60,Math.min(60,(mid-v)/slope))));
const TYPES={
  pyramidal:{label:"pyramidal-like excitatory",excitatory:true,gNa:90,gK:28,gateTau:.0028,myelinated:true},
  interneuron:{label:"fast-spiking inhibitory",excitatory:false,gNa:105,gK:38,gateTau:.0015,myelinated:false},
  relay:{label:"sensory relay-like",excitatory:true,gNa:82,gK:25,gateTau:.0035,myelinated:true},
  motor:{label:"projection/motor-like",excitatory:true,gNa:95,gK:32,gateTau:.0022,myelinated:true}
};
export class CatBiophysicalNeuronNetwork {
  constructor(options={}) {
    this.neurons=[];this.byGroup={};this.synapses=[];this.eventQueue=[];
    this.time=0;this.last={};this.totalSpikes=0;this.plasticity=options.plasticity!==false;
    for(const group of GROUPS) {
      this.byGroup[group]=[];
      for(let i=0;i<N_PER_GROUP;i++) {
        const type=i%12===0?"interneuron":i%12===1?"relay":i%12===2?"motor":"pyramidal",spec=TYPES[type];
        const cell={id:this.neurons.length,group,index:i,type,typeLabel:spec.label,
          soma:REST,dendriteApical:REST,dendriteBasal:REST,axon:REST,m:.05,h:.6,n:.32,
          sodiumCurrent:0,potassiumCurrent:0,gExc:0,gInh:0,adaptation:0,refractory:0,
          spikes:0,stepSpikeCount:0,rate:0,preTrace:0,postTrace:0,lastSpike:-1e9,
          myelinated:spec.myelinated,channelConductance:{sodium:spec.gNa,potassium:spec.gK}};
        this.neurons.push(cell);this.byGroup[group].push(cell);
      }
    }
    for(let source=0;source<this.neurons.length;source++) {
      const from=this.neurons[source];
      for(let k=0;k<5;k++) {
        const target=(source*7+k*19+11)%this.neurons.length;if(target===source)continue;
        const inhibitory=!TYPES[from.type].excitatory;
        this.synapses.push({source,target,weight:inhibitory?.16:.12,baseWeight:inhibitory?.16:.12,inhibitory,
          transmitter:inhibitory?"GABA":"glutamate",receptor:inhibitory?"GABA_A":"AMPA_NMDA",
          receptorState:{ampa:0,nmda:0,gabaA:0,gabaB:0},preTrace:0,postTrace:0,calciumTrace:0,eligibility:0,shortTermFacilitation:0,releaseUtilization:inhibitory?.18:.24,
          conductionDelay:from.myelinated?.0015:.006,releaseProbability:inhibitory?.72:.68,
          vesiclePool:1,cleft:0,released:0,reuptaken:0,pre:0,post:0});
      }
    }
    this.last=this.snapshot();
  }
  step(dt,drives={},reward=0) {
    const delta=clamp(dt,0,.1);if(delta===0)return this.snapshot();
    const steps=Math.max(1,Math.ceil(delta/.0025)),h=delta/steps;
    const external=Object.fromEntries(GROUPS.map(g=>[g,clamp(drives[g])]));
    for(const cell of this.neurons)cell.stepSpikeCount=0;
    let firedThisStep=0;
    for(let sub=0;sub<steps;sub++) {
      const now=this.time+sub*h,incoming={ampa:Array(this.neurons.length).fill(0),nmda:Array(this.neurons.length).fill(0),gabaA:Array(this.neurons.length).fill(0),gabaB:Array(this.neurons.length).fill(0)},due=[];
      for(let i=0;i<this.eventQueue.length;i++)if(this.eventQueue[i].due<=now)due.push(i);
      for(let i=due.length-1;i>=0;i--) {
        const event=this.eventQueue.splice(due[i],1)[0],syn=this.synapses[event.synapse];
        if(syn.vesiclePool>=.02){const amount=Math.min(syn.vesiclePool,syn.releaseProbability*(.25+syn.shortTermFacilitation*.12));syn.vesiclePool-=amount;syn.cleft+=amount;syn.released+=amount;syn.shortTermFacilitation=clamp(syn.shortTermFacilitation+.12,0,.8);syn.releaseUtilization=clamp(syn.releaseUtilization+.08*(1-syn.releaseUtilization),0,.95);}
      }
      for(const syn of this.synapses) {
        const recovery=1-Math.exp(-h/(syn.inhibitory?.75:.45));syn.vesiclePool=Math.min(1,syn.vesiclePool+(1-syn.vesiclePool)*recovery);syn.shortTermFacilitation*=Math.exp(-h/.18);syn.releaseUtilization+=(.24-syn.releaseUtilization)*(1-Math.exp(-h/.6));
        const uptake=syn.cleft*(1-Math.exp(-h/(syn.inhibitory?.010:.004)));syn.cleft=Math.max(0,syn.cleft-uptake);syn.reuptaken+=uptake;
        const conductance=syn.cleft*syn.weight*2.2,r=syn.receptorState;
        if(syn.inhibitory){r.gabaA+=(conductance-r.gabaA)*(1-Math.exp(-h/.012));r.gabaB+=(conductance*.22-r.gabaB)*(1-Math.exp(-h/.085));incoming.gabaA[syn.target]+=r.gabaA;incoming.gabaB[syn.target]+=r.gabaB;}
        else{r.ampa+=(conductance-r.ampa)*(1-Math.exp(-h/.004));r.nmda+=(conductance*.65-r.nmda)*(1-Math.exp(-h/.075));incoming.ampa[syn.target]+=r.ampa;incoming.nmda[syn.target]+=r.nmda;}
        syn.preTrace*=Math.exp(-h/.020);syn.postTrace*=Math.exp(-h/.025);syn.calciumTrace*=Math.exp(-h/.12);syn.eligibility*=Math.exp(-h/1.8);
      }
      for(const cell of this.neurons) {
        const spec=TYPES[cell.type],drive=external[cell.group],v=cell.soma;
        cell.dendriteApical+=(REST+drive*24-cell.dendriteApical)*(h/.018);
        cell.dendriteBasal+=(REST+drive*15-cell.dendriteBasal)*(h/.012);
        cell.gExc=Math.max(0,cell.gExc*Math.exp(-h/.006)+incoming.ampa[cell.id]+incoming.nmda[cell.id]);
        cell.gInh=Math.max(0,cell.gInh*Math.exp(-h/.010)+incoming.gabaA[cell.id]+incoming.gabaB[cell.id]);
        cell.adaptation*=Math.exp(-h/.15);cell.refractory=Math.max(0,cell.refractory-h);
        const mInf=sigmoid(v,-38,7),hInf=1-sigmoid(v,-52,6),nInf=sigmoid(v,-40,10);
        cell.m+=(mInf-cell.m)*(1-Math.exp(-h/spec.gateTau));
        cell.h+=(hInf-cell.h)*(1-Math.exp(-h/(spec.gateTau*4.5)));
        cell.n+=(nInf-cell.n)*(1-Math.exp(-h/(spec.gateTau*2.5)));
        cell.sodiumCurrent=spec.gNa*Math.pow(cell.m,3)*cell.h*(55-v);
        cell.potassiumCurrent=spec.gK*Math.pow(cell.n,4)*(-90-v);
        const dendriticCurrent=(cell.dendriteApical-REST)*.18+(cell.dendriteBasal-REST)*.12;
        const nmdaDrive=incoming.nmda[cell.id]*nmdaVoltageBlock(v);
        const synapticCurrent=incoming.ampa[cell.id]*(0-v)+nmdaDrive*(0-v)+incoming.gabaA[cell.id]*(-75-v)+incoming.gabaB[cell.id]*(-90-v);
        const channelCurrent=(cell.sodiumCurrent+cell.potassiumCurrent)*.00045;
        const leak=-(v-REST),injected=drive*22+dendriticCurrent*.3+synapticCurrent*.12+channelCurrent-cell.adaptation;
        cell.spikesThisSubstep=false;
        if(cell.refractory<=0) {
          cell.soma+=h*(leak+injected)/.020;
          if(cell.soma>=THRESHOLD+cell.adaptation*2.2) {
            cell.spikes++;cell.stepSpikeCount++;this.totalSpikes++;firedThisStep++;cell.spikesThisSubstep=true;
            cell.lastSpike=now;cell.soma=-68;cell.axon=25;cell.refractory=.002;
            cell.adaptation=Math.min(8,cell.adaptation+.8);cell.postTrace+=1;
            for(let si=0;si<this.synapses.length;si++)if(this.synapses[si].source===cell.id)
              this.eventQueue.push({due:now+this.synapses[si].conductionDelay,synapse:si});
          }
        } else {cell.soma=-68;cell.axon*=Math.exp(-h/.0015);}
        cell.preTrace*=Math.exp(-h/.020);cell.postTrace*=Math.exp(-h/.020);
        cell.rate=cell.rate*.96+(cell.spikesThisSubstep?40:0)*.04;
      }
      if(this.plasticity){for(const syn of this.synapses){const pre=this.neurons[syn.source],post=this.neurons[syn.target];
        applySynapticPlasticity(syn,{preSpike:pre.spikesThisSubstep,postSpike:post.spikesThisSubstep,reward,dt:h});
      }}
    }
    this.time+=delta;const groups={};
    for(const group of GROUPS) {
      const cells=this.byGroup[group],spikes=cells.reduce((sum,c)=>sum+c.stepSpikeCount,0);
      groups[group]={cells:cells.length,meanVoltage:Number((cells.reduce((sum,c)=>sum+c.soma,0)/cells.length).toFixed(3)),
        meanAdaptation:Number((cells.reduce((sum,c)=>sum+c.adaptation,0)/cells.length).toFixed(3)),
        spikeCount:spikes,meanRate:Number((cells.reduce((sum,c)=>sum+c.rate,0)/cells.length).toFixed(3)),drive:external[group]};
    }
    this.last={time:this.time,totalNeurons:this.neurons.length,totalSynapses:this.synapses.length,
      spikesThisStep:firedThisStep,totalSpikes:this.totalSpikes,groups,
      model:"HH-inspired conductance model with AMPA/NMDA, GABA_A/GABA_B proxies and reward-gated STDP",
      caveat:"Reduced computational model; channel gates and transmitter kinetics are illustrative, not feline parameter-fitted."};
    return this.snapshot();
  }
  snapshot() {
    const counts={};for(const cell of this.neurons)counts[cell.type]=(counts[cell.type]||0)+1;
    return {time:this.time,totalNeurons:this.neurons.length,totalSynapses:this.synapses.length,totalSpikes:this.totalSpikes,
      groups:this.last.groups||{},model:this.last.model||"HH-inspired gated conductance model",cellTypes:counts,
      channelGates:{sodiumActivation:"m",sodiumInactivation:"h",potassiumActivation:"n"},
      synapticTransmission:{queuedEvents:this.eventQueue.length,glutamate:this.synapses.filter(s=>s.transmitter==="glutamate").length,
        GABA:this.synapses.filter(s=>s.transmitter==="GABA").length,
        totalReleased:Number(this.synapses.reduce((sum,s)=>sum+s.released,0).toFixed(4)),
        totalReuptaken:Number(this.synapses.reduce((sum,s)=>sum+s.reuptaken,0).toFixed(4)),
        meanVesiclePool:Number((this.synapses.reduce((sum,s)=>sum+s.vesiclePool,0)/this.synapses.length).toFixed(4)),receptors:{AMPA:this.synapses.filter(s=>!s.inhibitory).length,NMDA:this.synapses.filter(s=>!s.inhibitory).length,GABA_A:this.synapses.filter(s=>s.inhibitory).length,GABA_B:this.synapses.filter(s=>s.inhibitory).length},meanCalciumTrace:Number((this.synapses.reduce((sum,s)=>sum+s.calciumTrace,0)/this.synapses.length).toFixed(5)),meanEligibility:Number((this.synapses.reduce((sum,s)=>sum+s.eligibility,0)/this.synapses.length).toFixed(5))},
      myelinatedAxons:this.neurons.filter(c=>c.myelinated).length,plasticity:this.plasticity,
      meanSynapticWeight:this.synapses.length?Number((this.synapses.reduce((sum,s)=>sum+s.weight,0)/this.synapses.length).toFixed(5)):0,
      caveat:"Reduced model with illustrative AMPA/NMDA and GABA_A/GABA_B kinetics, voltage-dependent NMDA block proxy, STDP and reward eligibility; not feline-calibrated physiology."};
  }
  exportState(){return {version:2,time:this.time,totalSpikes:this.totalSpikes,weights:this.synapses.map(s=>s.weight)};}
}
