// DIGI-CAT network integration: coupled phase oscillators, attention, prediction and sensorimotor feedback.
// All values are computational proxies, not measured feline EEG or a biological connectome.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
const smooth=(old,next,dt,tau)=>old+(next-old)*(1-Math.exp(-Math.max(0,dt)/tau));
const GROUPS=["eat","play","rest","explore"];
const BANDS={delta:[1,4],theta:[4,8],alpha:[8,13],beta:[13,30],gamma:[30,80]};
const BASE_HZ={eat:5,play:20,rest:2,explore:8};
const COUPLING={eat:{play:.12,rest:.22,explore:.18},play:{rest:.20,explore:.42},rest:{explore:.30}};

export class CatNetworkIntegration {
  constructor({couplingStrength=.8}={}){
    this.time=0;this.couplingStrength=clamp(couplingStrength,0,2);
    this.phase={eat:0,play:1.1,rest:2.2,explore:3.3};
    this.phaseFrequencyHz={...BASE_HZ};
    this.activity=Object.fromEntries(GROUPS.map(k=>[k,0]));
    this.bandPower={delta:.2,theta:.2,alpha:.2,beta:.2,gamma:.2};
    this.coherence={global:0,frontBack:0,sensoryMotor:0};
    this.attention={focus:"none",strength:0,competition:0};
    this.prediction={expected:0,observed:0,error:0,precision:.5};
    this.homeostatic={targetRate:4,rateError:0,excitability:1};
    this.sensorimotor={efferenceCopy:0,feedbackError:0,closedLoop:0};
    this.actionBias={eat:0,play:0,rest:0,explore:0};
    this.last={};
  }
  step({dt=.01,neuronal={},sensory={},action="explore",actionDrive={},sleep={},motor={},stress=0,reward=0,novelty=0}={}){
    const d=clamp(dt,0,.1),oldPhase={...this.phase};this.time+=d;
    const groups=neuronal.groups||{};
    const rates=GROUPS.map(g=>clamp((groups[g]?.meanRate||0)/40));
    const drives=GROUPS.map(g=>clamp(actionDrive[g]||0));
    const sleepDepth=clamp(sleep.pressure||0),arousal=clamp(Math.max(...drives)+clamp(stress)*.35);
    const noveltyLevel=clamp(novelty);
    const hz={
      eat:BASE_HZ.eat+drives[0]*1.4,
      play:BASE_HZ.play+arousal*5,
      rest:Math.max(1,BASE_HZ.rest+sleepDepth*1.5-arousal*.6),
      explore:BASE_HZ.explore+noveltyLevel*3+clamp(sensory.visual||0)*1.5
    };
    this.phaseFrequencyHz={...hz};
    // Kuramoto-style coupling: every phase update uses the same previous-step phases.
    for(let i=0;i<GROUPS.length;i++){
      const from=GROUPS[i];let coupling=0,weight=0;
      for(let j=0;j<GROUPS.length;j++){
        if(i===j)continue;
        const to=GROUPS[j],w=COUPLING[from]?.[to]??COUPLING[to]?.[from]??0;
        if(w){coupling+=w*Math.sin(oldPhase[to]-oldPhase[from]);weight+=w;}
      }
      const coupled=weight?coupling/weight:0;
      this.phase[from]=(oldPhase[from]+2*Math.PI*hz[from]*d+this.couplingStrength*coupled*d)%(2*Math.PI);
      this.activity[from]=smooth(this.activity[from],clamp((rates[i]+drives[i])*.5),d,.08);
    }
    const mean=rates.reduce((a,b)=>a+b,0)/rates.length;
    const variance=rates.reduce((a,b)=>a+(b-mean)**2,0)/rates.length;
    const rateSynchrony=clamp(1-Math.sqrt(variance)*1.8);
    const phases=GROUPS.map(g=>this.phase[g]);
    const meanCos=phases.reduce((z,p)=>z+Math.cos(p),0)/phases.length;
    const meanSin=phases.reduce((z,p)=>z+Math.sin(p),0)/phases.length;
    const phaseLocking=clamp(Math.sqrt(meanCos*meanCos+meanSin*meanSin));
    const targets={
      delta:clamp(sleepDepth*.75+(1-arousal)*.12),
      theta:clamp(.18+noveltyLevel*.35+sleepDepth*.22),
      alpha:clamp(.12+(1-arousal)*.35),
      beta:clamp(.12+arousal*.5),
      gamma:clamp(.08+clamp(sensory.visual||0)*.24+clamp(sensory.auditory||0)*.18+clamp(sensory.touch||0)*.18)
    };
    for(const band of Object.keys(BANDS))this.bandPower[band]=smooth(this.bandPower[band],targets[band],d,.35);
    this.coherence={
      global:Number(clamp(phaseLocking*.65+rateSynchrony*.35).toFixed(4)),
      phaseLocking:Number(phaseLocking.toFixed(4)),
      rateSynchrony:Number(rateSynchrony.toFixed(4)),
      frontBack:Number(clamp((Math.cos(this.phase.explore-this.phase.rest)+1)/2).toFixed(4)),
      sensoryMotor:Number(clamp((Math.cos(this.phase.explore-this.phase.play)+1)/2).toFixed(4))
    };
    const candidates=[
      ["visual",sensory.visual||0],["sound",sensory.auditory||0],["touch",sensory.touch||0],
      ["smell",sensory.smell||0],["balance",sensory.balance||0],
      ["need",Math.max(drives[0],drives[2])],["novelty",noveltyLevel]
    ].map(([name,value])=>[name,clamp(value)]).sort((a,b)=>b[1]-a[1]);
    const first=candidates[0]||["none",0],second=candidates[1]||["none",0];
    this.attention={focus:first[1]>.04?first[0]:"none",strength:Number(first[1].toFixed(4)),competition:Number(clamp(second[1]/Math.max(.001,first[1])).toFixed(4))};
    const expected=clamp(this.prediction.expected*.75+clamp(actionDrive[action]||0)*.25);
    const observed=clamp((neuronal.spikesThisStep||0)/Math.max(1,neuronal.totalNeurons||96)*5);
    const error=clamp(Math.abs(observed-expected));
    this.prediction={expected,observed,error,precision:Number(clamp(1-error).toFixed(4))};
    const meanRate=GROUPS.reduce((a,g)=>a+(groups[g]?.meanRate||0),0)/GROUPS.length;
    const rateError=4-meanRate;
    this.homeostatic={targetRate:4,rateError:Number(rateError.toFixed(4)),excitability:Number(clamp(1+rateError*.018,.75,1.25).toFixed(4))};
    const motorSpeed=clamp(motor.speed||0),motorEffort=clamp(motor.energyCost??motorSpeed);
    const efferenceCopy=clamp((actionDrive[action]||0)*Math.max(motorSpeed,motorEffort*.5));
    const sensoryFeedback=clamp((sensory.touch||0)*.45+(sensory.balance||0)*.35+(sensory.visual||0)*.2);
    const feedbackError=clamp(Math.abs(efferenceCopy-sensoryFeedback));
    this.sensorimotor={efferenceCopy:Number(efferenceCopy.toFixed(4)),motorEffort:Number(motorEffort.toFixed(4)),feedbackError:Number(feedbackError.toFixed(4)),closedLoop:Number(clamp(1-feedbackError).toFixed(4))};
    const focusBoost=this.attention.strength*.035;
    this.actionBias={eat:action==="eat"?focusBoost:0,play:action==="play"?focusBoost:0,rest:action==="rest"?focusBoost:0,explore:action==="explore"?focusBoost:0};
    this.last={time:this.time,dominantBand:Object.entries(this.bandPower).sort((a,b)=>b[1]-a[1])[0][0],arousal,sleepDepth,phaseLocking,reward:clamp((reward+1)/2)};
    return this.snapshot();
  }
  snapshot(){return {time:this.time,couplingStrength:this.couplingStrength,phase:{...this.phase},phaseFrequencyHz:{...this.phaseFrequencyHz},bandPower:{...this.bandPower},coherence:{...this.coherence},attention:{...this.attention},prediction:{...this.prediction},homeostatic:{...this.homeostatic},sensorimotor:{...this.sensorimotor},actionBias:{...this.actionBias},last:{...this.last},caveat:"Coupled oscillators, EEG-band powers, phase locking, prediction and homeostatic gain are simplified computational indicators, not measured feline neural signals."};}
}
