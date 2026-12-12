// DIGI-CAT abstract bone-remodeling and growth-support cues.
// Educational simulation only; not bone density, anatomy, or clinical physiology.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):min;
const smooth=(a,b,dt,rate=.55)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatBoneRemodelingSystem{
  constructor(initial={}){
    this.state={formationCue:.35,resorptionCue:.25,remodelingBalance:.6,densityProxy:.5,growthSupport:.4,strainLoad:0,recoverySupport:.5,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const activity=clamp(input.loadBearingActivity??input.activity??0);
    const nutrition=clamp(input.mineralNutrition??.5);
    const energy=clamp(input.energyReserve??.5);
    const growth=clamp(input.growthStage??.35);
    const recovery=clamp(input.recovery??.5);
    const stress=clamp(input.stress??0);
    const strain=clamp(input.mechanicalStrain??activity*.25);
    const endocrine=clamp(input.growthSignal??.5);
    const strainLoad=clamp(strain*.65+activity*.2+stress*.15);
    const formation=clamp(.18+activity*.24+nutrition*.22+energy*.14+growth*.12+endocrine*.1+recovery*.08-stress*.12);
    const resorption=clamp(.12+stress*.25+strainLoad*.2+(1-nutrition)*.18+(1-recovery)*.12+(1-growth)*.05);
    const balance=clamp(.5+(formation-resorption)*.5);
    const growthSupport=clamp(growth*.35+nutrition*.25+energy*.2+endocrine*.2);
    const recoverySupport=clamp(recovery*.45+energy*.3+nutrition*.25);
    const density=clamp(this.state.densityProxy+(balance-.5)*.025*clamp(dt,0,.1)*60);
    const targets={formationCue:formation,resorptionCue:resorption,remodelingBalance:balance,densityProxy:density,growthSupport,strainLoad,recoverySupport};
    const d=clamp(dt,0,.1);for(const [k,v] of Object.entries(targets))this.state[k]=smooth(this.state[k],v,d,.55);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={formationCue:.35,resorptionCue:.25,remodelingBalance:.6,densityProxy:.5,growthSupport:.4,strainLoad:0,recoverySupport:.5};return this.snapshot();}
}
