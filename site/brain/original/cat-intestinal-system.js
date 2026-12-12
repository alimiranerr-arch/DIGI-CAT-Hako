// Abstract intestinal motility and nutrient-availability cues for DIGI-CAT.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.6)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatIntestinalSystem{
  constructor(initial={}){
    this.state={motility:.35,transitProgress:0,absorptionCue:0,nutrientAvailability:.35,gutLoad:0,digestiveComfort:.8,feedingCue:0,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const food=clamp(input.foodIntake??0);
    const digestion=clamp(input.digestionProgress??0);
    const stomach=clamp(input.stomachFill??food);
    const energy=clamp(input.energyReserve??.5);
    const activity=clamp(input.activity??0);
    const hydration=clamp(input.hydration??.7);
    const stress=clamp(input.stress??0);
    const rest=clamp(input.rest??0);
    const motilityTarget=clamp(.22+digestion*.42+hydration*.12+rest*.12-stress*.22-activity*.08);
    const transitTarget=clamp(this.state.transitProgress+motilityTarget*clamp(dt,0,.1)*.8);
    const absorptionTarget=clamp(digestion*.58+transitTarget*.24+stomach*.18);
    const nutrientTarget=clamp(this.state.nutrientAvailability*.94+absorptionTarget*.12-energy*.06);
    const loadTarget=clamp(stomach*.62+food*.2+digestion*.18-transitTarget*.08);
    const comfortTarget=clamp(.92-stress*.25-loadTarget*.24-(1-hydration)*.16-activity*.05);
    const feedTarget=clamp((1-energy)*.55+(1-this.state.nutrientAvailability)*.25);
    const d=clamp(dt,0,.1);
    const values={motility:motilityTarget,transitProgress:transitTarget,absorptionCue:absorptionTarget,nutrientAvailability:nutrientTarget,gutLoad:loadTarget,digestiveComfort:comfortTarget,feedingCue:feedTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,k==="transitProgress"?.25:.6);
    if(this.state.transitProgress>.98)this.state.transitProgress=0;
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={motility:.35,transitProgress:0,absorptionCue:0,nutrientAvailability:.35,gutLoad:0,digestiveComfort:.8,feedingCue:0};return this.snapshot();}
}
