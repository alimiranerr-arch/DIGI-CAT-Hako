// Abstract tendon/ligament load-transfer cues for an educational cat simulation.
// Normalized signals only: no anatomical force, tissue stress, or injury prediction.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):min;
const smooth=(a,b,dt,rate=3)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatTendonLigamentSystem{
 constructor(){this.state={forelimbTendonLoad:0,hindlimbTendonLoad:0,axialTendonLoad:0,elasticRecoil:0,ligamentSupport:1,stabilitySupport:1,loadTransfer:0, tissueRecovery:1};}
 update(input={},dt=1/60){
  const m=input.muscleIntent||{},f=input.muscleFiberIntent||{},j=input.jointIntent||{};
  const capacity=clamp(f.availableCapacity??1),fatigue=clamp(f.fatigue??0),balance=clamp(input.balance??.5);
  const front=clamp((clamp(m.forelimbFlexor)+clamp(m.forelimbExtensor))*.5*capacity);
  const hind=clamp((clamp(m.hindlimbFlexor)+clamp(m.hindlimbExtensor))*.5*capacity);
  const axial=clamp((clamp(m.axialFlexor)+clamp(m.axialExtensor))*.5*capacity);
  const strain=clamp(input.mechanicalStrain??0),asym=clamp(input.jointAsymmetry??0),recovery=clamp(input.recovery??f.recovery??0);
  const ligament=clamp(1-strain*.55-asym*.35+(balance-.5)*.12);
  const target={forelimbTendonLoad:front,hindlimbTendonLoad:hind,axialTendonLoad:axial,elasticRecoil:clamp((front+hind+axial)/3*(1-fatigue)*.72),ligamentSupport:ligament,stabilitySupport:clamp(ligament*balance),loadTransfer:clamp((front+hind+axial)/3*capacity),tissueRecovery:recovery};
  const d=clamp(dt,0,.1);for(const k of Object.keys(target))this.state[k]=smooth(this.state[k],target[k],d,k==="tissueRecovery"?1.5:3);
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state});}
 reset(){this.state={forelimbTendonLoad:0,hindlimbTendonLoad:0,axialTendonLoad:0,elasticRecoil:0,ligamentSupport:1,stabilitySupport:1,loadTransfer:0,tissueRecovery:1};return this.snapshot();}
}
