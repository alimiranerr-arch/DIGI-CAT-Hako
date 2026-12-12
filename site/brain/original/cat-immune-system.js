// DIGI-CAT abstract immune-response cues. Educational simulation only.
const clamp=(value,min=0,max=1)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):0;
const smooth=(current,target,dt,rate=.8)=>current+(target-current)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatImmuneSystem{
  constructor(initial={}){
    this.state={defenseReadiness:.25,inflammationSignal:0,recoverySignal:.2,immuneLoad:0,barrierSupport:.5,energyCost:0,resolutionProgress:0,...initial};
    for(const key of Object.keys(this.state))this.state[key]=clamp(this.state[key]);
  }
  update(input={},dt=1/60){
    const challenge=clamp(input.challengeLevel??input.environmentalChallenge??0);
    const irritation=clamp(input.irritationCue??0);
    const tissueStress=clamp(input.tissueStress??0);
    const stress=clamp(input.stress??0);
    const rest=clamp(input.rest??input.sleepQuality??0);
    const nutrition=clamp(input.energyReserve??input.nutrition??.5);
    const hydration=clamp(input.hydration??.5);
    const priorLoad=this.state.immuneLoad;
    const loadTarget=clamp(challenge*.58+irritation*.22+tissueStress*.2);
    const recoverySupport=clamp(rest*.35+nutrition*.35+hydration*.3);
    const defenseTarget=clamp(.2+challenge*.48+irritation*.16+recoverySupport*.16-stress*.12);
    const inflammationTarget=clamp(challenge*.42+irritation*.38+tissueStress*.2);
    const recoveryTarget=clamp(recoverySupport*(1-loadTarget*.55));
    const resolutionTarget=clamp(recoverySupport*(1-loadTarget));
    const dtSafe=clamp(dt,0,.1);
    this.state.immuneLoad=smooth(priorLoad,loadTarget,dtSafe,1.05);
    this.state.defenseReadiness=smooth(this.state.defenseReadiness,defenseTarget,dtSafe,.9);
    this.state.inflammationSignal=smooth(this.state.inflammationSignal,inflammationTarget,dtSafe,.75);
    this.state.recoverySignal=smooth(this.state.recoverySignal,recoveryTarget,dtSafe,.55);
    this.state.barrierSupport=smooth(this.state.barrierSupport,clamp(.35+hydration*.35+nutrition*.3),dtSafe,.35);
    this.state.energyCost=smooth(this.state.energyCost,clamp(this.state.immuneLoad*.55+this.state.inflammationSignal*.25),dtSafe,.8);
    this.state.resolutionProgress=smooth(this.state.resolutionProgress,resolutionTarget,dtSafe,.3);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={defenseReadiness:.25,inflammationSignal:0,recoverySignal:.2,immuneLoad:0,barrierSupport:.5,energyCost:0,resolutionProgress:0};return this.snapshot();}
}
