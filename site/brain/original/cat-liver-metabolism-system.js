// Abstract hepatic nutrient-processing cues for DIGI-CAT; not liver physiology.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.6)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatLiverMetabolismSystem{
  constructor(initial={}){
    this.state={nutrientProcessing:0,energyBuffer:.5,glucoseAvailability:.5,storageCue:.25,mobilizationCue:.25,processingLoad:0,metabolicSupport:.5,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const absorbed=clamp(input.absorbedNutrients??0);
    const energy=clamp(input.energyReserve??.5);
    const activity=clamp(input.activity??0);
    const hydration=clamp(input.hydration??.7);
    const stress=clamp(input.stress??0);
    const fasting=clamp(input.fasting??0);
    const intestinal=clamp(input.intestinalAbsorption??absorbed);
    const processingTarget=clamp(absorbed*.55+intestinal*.35+energy*.1);
    const bufferTarget=clamp(this.state.energyBuffer*.82+absorbed*.22-activity*.12-fasting*.08);
    const glucoseTarget=clamp(.2+bufferTarget*.42+absorbed*.25+this.state.mobilizationCue*.13);
    const storageTarget=clamp(absorbed*.55+Math.max(0,energy-.65)*.35-fasting*.1);
    const mobilizationTarget=clamp((1-energy)*.48+activity*.28+fasting*.24);
    const loadTarget=clamp(processingTarget*.48+activity*.16+stress*.18+(1-hydration)*.18);
    const supportTarget=clamp(.2+energy*.3+hydration*.2+processingTarget*.3-stress*.12);
    const d=clamp(dt,0,.1);
    const values={nutrientProcessing:processingTarget,energyBuffer:bufferTarget,glucoseAvailability:glucoseTarget,storageCue:storageTarget,mobilizationCue:mobilizationTarget,processingLoad:loadTarget,metabolicSupport:supportTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,k==="energyBuffer"?.35:.6);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={nutrientProcessing:0,energyBuffer:.5,glucoseAvailability:.5,storageCue:.25,mobilizationCue:.25,processingLoad:0,metabolicSupport:.5};return this.snapshot();}
}
