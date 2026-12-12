// Abstract lymphatic and tissue-fluid balance cues. Educational simulation only.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.6)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatLymphaticSystem{
  constructor(initial={}){
    this.state={tissueFluidLoad:.25,lymphReturnCue:.35,drainageEfficiency:.7,immuneTrafficCue:.2,lymphaticLoad:0,fluidBalanceSupport:.6,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const tissueFluid=clamp(input.tissueFluid??.25);
    const circulation=clamp(input.circulationFlow??.5);
    const movement=clamp(input.movement??0);
    const hydration=clamp(input.hydration??.7);
    const immune=clamp(input.immuneActivity??.2);
    const inflammation=clamp(input.inflammationCue??0);
    const stress=clamp(input.stress??0);
    const drainageTarget=clamp(.22+circulation*.24+movement*.28+hydration*.12-inflammation*.16);
    const returnTarget=clamp(drainageTarget*.62+tissueFluid*.22+movement*.16);
    const tissueTarget=clamp(tissueFluid*.62+inflammation*.22+hydration*.1-returnTarget*.18);
    const trafficTarget=clamp(immune*.72+inflammation*.28);
    const loadTarget=clamp(tissueTarget*.42+trafficTarget*.25+inflammation*.2+(1-drainageTarget)*.13);
    const supportTarget=clamp(drainageTarget*.45+returnTarget*.3+circulation*.15+(1-stress)*.1);
    const d=clamp(dt,0,.1);
    const values={tissueFluidLoad:tissueTarget,lymphReturnCue:returnTarget,drainageEfficiency:drainageTarget,immuneTrafficCue:trafficTarget,lymphaticLoad:loadTarget,fluidBalanceSupport:supportTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,.6);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={tissueFluidLoad:.25,lymphReturnCue:.35,drainageEfficiency:.7,immuneTrafficCue:.2,lymphaticLoad:0,fluidBalanceSupport:.6};return this.snapshot();}
}
