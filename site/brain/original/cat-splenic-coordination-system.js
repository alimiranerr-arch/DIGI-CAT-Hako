// Abstract spleen-inspired immune coordination cues. Educational simulation only.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.6)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatSplenicCoordinationSystem{
  constructor(initial={}){
    this.state={immuneSurveillance:.3,cellCoordination:.25,responseMobilization:.2,filteringLoad:0,immuneReserve:.65,recoverySupport:.5,coordinationStability:.7,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const immuneLoad=clamp(input.immuneLoad??0);
    const defense=clamp(input.defenseReadiness??.25);
    const inflammation=clamp(input.inflammationSignal??0);
    const circulation=clamp(input.circulationFlow??.5);
    const lymphTraffic=clamp(input.lymphTraffic??.2);
    const energy=clamp(input.energyReserve??.5);
    const stress=clamp(input.stress??0);
    const challenge=clamp(input.challengeCue??0);
    const surveillanceTarget=clamp(.2+defense*.35+circulation*.18+lymphTraffic*.17+challenge*.1);
    const mobilizationTarget=clamp(immuneLoad*.34+inflammation*.22+challenge*.28+defense*.16);
    const coordinationTarget=clamp(surveillanceTarget*.3+mobilizationTarget*.34+lymphTraffic*.2+energy*.16-stress*.12);
    const filteringTarget=clamp(immuneLoad*.42+inflammation*.2+circulation*.18+challenge*.2);
    const reserveTarget=clamp(.25+energy*.42+defense*.18-immuneLoad*.25-stress*.1);
    const recoveryTarget=clamp(energy*.38+(1-immuneLoad)*.32+(1-inflammation)*.2+(1-stress)*.1);
    const stabilityTarget=clamp(1-Math.abs(coordinationTarget-surveillanceTarget)*.5-immuneLoad*.2-stress*.12);
    const d=clamp(dt,0,.1);
    const values={immuneSurveillance:surveillanceTarget,cellCoordination:coordinationTarget,responseMobilization:mobilizationTarget,filteringLoad:filteringTarget,immuneReserve:reserveTarget,recoverySupport:recoveryTarget,coordinationStability:stabilityTarget};
    for(const [k,v] of Object.entries(values))this.state[k]=smooth(this.state[k],v,d,.62);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={immuneSurveillance:.3,cellCoordination:.25,responseMobilization:.2,filteringLoad:0,immuneReserve:.65,recoverySupport:.5,coordinationStability:.7};return this.snapshot();}
}
