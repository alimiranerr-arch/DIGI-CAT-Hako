// DIGI-CAT abstract bone-marrow-inspired blood-cell support cues.
// Educational simulation only; not cell counts or hematology.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):min;
const smooth=(a,b,dt,rate=.7)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatBoneMarrowSystem{
  constructor(initial={}){
    this.state={productionReadiness:.35,redCellSupport:.35,whiteCellSupport:.3,plateletSupport:.3,marrowWorkload:.15,recoverySupport:.5,productionBalance:.7,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const immuneLoad=clamp(input.immuneLoad??0), defense=clamp(input.defenseReadiness??.25);
    const energy=clamp(input.energyReserve??.5), hydration=clamp(input.hydration??.5);
    const circulation=clamp(input.circulationFlow??.5), rest=clamp(input.rest??.5);
    const challenge=clamp(input.challengeCue??0), stress=clamp(input.stress??0);
    const resources=clamp(energy*.42+hydration*.24+rest*.34);
    const workload=clamp(immuneLoad*.38+challenge*.25+defense*.17+stress*.2);
    const readiness=clamp(resources*.58+(1-workload)*.22+circulation*.2);
    const white=clamp(readiness*.52+defense*.25+challenge*.23);
    const red=clamp(readiness*.62+circulation*.24+energy*.14);
    const platelets=clamp(readiness*.58+resources*.24+(1-stress)*.18);
    const recovery=clamp(resources*.55+(1-immuneLoad)*.25+(1-stress)*.2);
    const balance=clamp(1-Math.abs(red-white)*.35-Math.abs(white-platelets)*.35-workload*.18);
    const targets={productionReadiness:readiness,redCellSupport:red,whiteCellSupport:white,plateletSupport:platelets,marrowWorkload:workload,recoverySupport:recovery,productionBalance:balance};
    const d=clamp(dt,0,.1); for(const [k,v] of Object.entries(targets))this.state[k]=smooth(this.state[k],v,d,.72);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={productionReadiness:.35,redCellSupport:.35,whiteCellSupport:.3,plateletSupport:.3,marrowWorkload:.15,recoverySupport:.5,productionBalance:.7};return this.snapshot();}
}
