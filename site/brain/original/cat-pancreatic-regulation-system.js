// Abstract pancreatic glucose-regulation cues for DIGI-CAT.
// Signals are normalized teaching proxies, not hormone concentrations or medical data.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.6)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatPancreaticRegulationSystem{
  constructor(initial={}){
    this.state={glucoseBalance:.5,insulinLikeResponse:.25,glucagonLikeResponse:.25,glucoseUptakeCue:.25,glucoseReleaseCue:.25,regulationStability:.7,regulationLoad:0,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const glucose=clamp(input.glucoseAvailability??.5);
    const energy=clamp(input.energyReserve??.5);
    const absorbed=clamp(input.absorbedNutrients??0);
    const activity=clamp(input.activity??0);
    const stress=clamp(input.stress??0);
    const fasting=clamp(input.fasting??0);
    const insulinTarget=clamp(glucose*.62+absorbed*.2+Math.max(0,glucose-.55)*.18);
    const glucagonTarget=clamp((1-glucose)*.48+(1-energy)*.32+fasting*.2);
    const uptakeTarget=clamp(insulinTarget*.72+activity*.18+glucose*.1);
    const releaseTarget=clamp(glucagonTarget*.68+energy*.12+fasting*.2);
    const balanceTarget=clamp(glucose*.58+energy*.2+releaseTarget*.12-uptakeTarget*.1);
    const stabilityTarget=clamp(1-Math.abs(glucose-.55)*.55-Math.abs(insulinTarget-glucagonTarget)*.18-stress*.12);
    const loadTarget=clamp(Math.abs(glucose-.5)*.5+stress*.2+activity*.12+fasting*.18);
    const d=clamp(dt,0,.1);
    const values={glucoseBalance:balanceTarget,insulinLikeResponse:insulinTarget,glucagonLikeResponse:glucagonTarget,glucoseUptakeCue:uptakeTarget,glucoseReleaseCue:releaseTarget,regulationStability:stabilityTarget,regulationLoad:loadTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,.65);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={glucoseBalance:.5,insulinLikeResponse:.25,glucagonLikeResponse:.25,glucoseUptakeCue:.25,glucoseReleaseCue:.25,regulationStability:.7,regulationLoad:0};return this.snapshot();}
}
