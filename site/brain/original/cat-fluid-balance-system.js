// DIGI-CAT abstract fluid-balance / renal-regulation cues. Educational simulation only.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.65)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatFluidBalanceSystem{
  constructor(initial={}){
    this.state={fluidReserve:.7,fluidBalance:.7,renalWorkload:.15,urineOutputCue:.35,thirstDrive:.2,conservationMode:0,electrolyteStabilityProxy:.7,fluidEnergyCost:0,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const intake=clamp(input.waterIntake??0);
    const hydration=clamp(input.hydration??.7);
    const activity=clamp(input.activity??0);
    const heatLoad=clamp(input.heatLoad??0);
    const humidity=clamp(input.humidity??.5);
    const rest=clamp(input.rest??0);
    const fluidLoss=clamp(input.fluidLossCue??(activity*.12+heatLoad*.18));
    const reserveTarget=clamp(hydration*.55+this.state.fluidReserve*.25+intake*.45-fluidLoss*.45);
    const balanceTarget=clamp(reserveTarget*.72+hydration*.28);
    const workloadTarget=clamp(.12+fluidLoss*.42+heatLoad*.16+activity*.12+(1-hydration)*.28-rest*.08);
    const urineTarget=clamp(balanceTarget*(1-activity*.25)*(1-heatLoad*.18));
    const thirstTarget=clamp((1-balanceTarget)*.72+heatLoad*.12+activity*.08);
    const conservationTarget=clamp((1-balanceTarget)*.65+fluidLoss*.25);
    const electrolyteTarget=clamp(1-Math.abs(balanceTarget-.68)*.7-fluidLoss*.18);
    const costTarget=clamp(workloadTarget*.45+fluidLoss*.25);
    const d=clamp(dt,0,.1);
    const values={fluidReserve:reserveTarget,fluidBalance:balanceTarget,renalWorkload:workloadTarget,urineOutputCue:urineTarget,thirstDrive:thirstTarget,conservationMode:conservationTarget,electrolyteStabilityProxy:electrolyteTarget,fluidEnergyCost:costTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,k==="fluidReserve"?.4:.65);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={fluidReserve:.7,fluidBalance:.7,renalWorkload:.15,urineOutputCue:.35,thirstDrive:.2,conservationMode:0,electrolyteStabilityProxy:.7,fluidEnergyCost:0};return this.snapshot();}
}
