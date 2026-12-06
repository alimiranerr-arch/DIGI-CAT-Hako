// DIGI-CAT network integration: rhythms, attention, prediction and sensorimotor feedback.
// These are computational proxies, not measured feline EEG or a biological connectome.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
const smooth=(old,next,dt,tau)=>old+(next-old)*(1-Math.exp(-Math.max(0,dt)/tau));
const GROUPS=["eat","play","rest","explore"];
const BANDS={delta:[1,4],theta:[4,8],alpha:[8,13],beta:[13,30],gamma:[30,80]};

export class CatNetworkIntegration {
  constructor(){
    this.time=0;
    this.phase={eat:0,play:1.1,rest:2.2,explore:3.3};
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
    const d=clamp(dt,0,.1);this.time+=d;
    const groups=neuronal.groups||{};
    const rates=GROUPS.map(g=>clamp((groups[g]?.meanRate||0)/40));
    const drives=GROUPS.map(g=>clamp(actionDrive[g]||0));
    GROUPS.forEach((g,i)=>{this.activity[g]=smooth(this.activity[g],clamp((rates[i]+drives[i])*.5),d,.08);this.phase[g]=(this.phase[g]+d*(2*Math.PI*(g==="rest"?2:g==="explore"?7:g==="play"?18:5)))%(2*Math.PI);});
    const mean=rates.reduce((a,b)=>a+b,0)/rates.length;
    const variance=rates.reduce((a,b)=>a+(b-mean)**2,0)/rates.length;
    const synchrony=clamp(1-Math.sqrt(variance)*1.8);
    const sleepDepth=clamp(sleep.pressure||0);
    const arousal=clamp(Math.max(...drives)+clamp(stress)*.35);
    const targets={
      delta:clamp(sleepDepth*.75+(1-arousal)*.12),
      theta:clamp(.18+clamp(novelty)*.35+sleepDepth*.22),
      alpha:clamp(.12+(1-arousal)*.35),
      beta:clamp(.12+arousal*.5),
      gamma:clamp(.08+clamp(sensory.visual||0)*.24+clamp(sensory.auditory||0)*.18+clamp(sensory.touch||0)*.18)
    };
    for(const band of Object.keys(BANDS))this.bandPower[band]=smooth(this.bandPower[band],targets[band],d,.35);
    const phases=GROUPS.map(g=>this.phase[g]);
    const phaseCoherence=Math.abs(phases.reduce((z,p)=>z+Math.cos(p),0)/phases.length);
    this.coherence={
      global:Number(clamp(phaseCoherence*.45+synchrony*.55).toFixed(4)),
      frontBack:Number(clamp((Math.cos(this.phase.explore-this.phase.rest)+1)/2).toFixed(4)),
      sensoryMotor:Number(clamp((Math.cos(this.phase.explore-this.phase.play)+1)/2).toFixed(4))
    };
    const candidates=[
      ["visual",sensory.visual||0],["sound",sensory.auditory||0],["touch",sensory.touch||0],
      ["smell",sensory.smell||0],["balance",sensory.balance||0],
      ["need",Math.max(drives[0],drives[2])],["novelty",novelty]
    ].map(([name,value])=>[name,clamp(value)]).sort((a,b)=>b[1]-a[1]);
    const first=candidates[0]||["none",0],second=candidates[1]||["none",0];
    this.attention={focus:first[1]>.04?first[0]:"none",strength:Number(first[1].toFixed(4)),competition:Number(clamp(second[1]/Math.max(.001,first[1])).toFixed(4))};
    const expected=clamp(this.prediction.expected*.75+clamp(actionDrive[action]||0)*.25);
    const observed=clamp((neuronal.spikesThisStep||0)/Math.max(1,neuronal.totalNeurons||96)*5);
    const error=clamp(Math.abs(observed-expected));
    this.prediction={expected,observed,error,precision:Number(clamp(1-error).toFixed(4))};
    const meanRate=(GROUPS.reduce((a,g)=>a+(groups[g]?.meanRate||0),0)/GROUPS.length);
    const rateError=4-meanRate;
    this.homeostatic={targetRate:4,rateError:Number(rateError.toFixed(4)),excitability:Number(clamp(1+rateError*.018,.75,1.25).toFixed(4))};
    const motorSpeed=clamp(motor.speed||0),motorEffort=clamp(motor.energyCost||motorSpeed);
    const efferenceCopy=clamp((actionDrive[action]||0)*motorSpeed);
    const sensoryFeedback=clamp((sensory.touch||0)*.45+(sensory.balance||0)*.35+(sensory.visual||0)*.2);
    const feedbackError=clamp(Math.abs(efferenceCopy-sensoryFeedback));
    this.sensorimotor={efferenceCopy:Number(efferenceCopy.toFixed(4)),feedbackError:Number(feedbackError.toFixed(4)),closedLoop:Number(clamp(1-feedbackError).toFixed(4))};
    const focusBoost=this.attention.strength*.035;
    const precisionBoost=this.prediction.precision*.012;
    this.actionBias={eat:action==="eat"?focusBoost:0,play:action==="play"?focusBoost:0,rest:action==="rest"?focusBoost:0,explore:action==="explore"?focusBoost:0};
    this.last={time:this.time,dominantBand:Object.entries(this.bandPower).sort((a,b)=>b[1]-a[1])[0][0],arousal,sleepDepth,reward:clamp((reward+1)/2)};
    return this.snapshot();
  }
  snapshot(){return {time:this.time,bandPower:{...this.bandPower},coherence:{...this.coherence},attention:{...this.attention},prediction:{...this.prediction},homeostatic:{...this.homeostatic},sensorimotor:{...this.sensorimotor},actionBias:{...this.actionBias},last:{...this.last},caveat:"EEG-band labels, phase coherence, predictive error and homeostatic gain are simplified computational indicators, not measured cat brain signals."};}
}
