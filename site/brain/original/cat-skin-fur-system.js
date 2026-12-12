// Abstract skin, coat and follicle response cues for DIGI-CAT.
// This is a visual/educational layer, not anatomical skin or hair-growth physiology.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):min;
const smooth=(a,b,dt,rate=3)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
const REGIONS=new Set(['muzzle','ears','back','belly','forelimbs','hindlimbs','tail','paws','unknown']);
export class CatSkinFurSystem{
 constructor(){this.state={skinContact:0,surfaceSensitivity:.5,coatCoverage:.8,follicleActivity:0,furLift:0,furMotion:0,skinHydration:.7,thermalInsulation:.7,regionalContact:0,dominantRegion:'unknown'};}
 update(input={},dt=1/60){
  const contacts=Array.isArray(input.contacts)?input.contacts.slice(0,32):[];
  const valid=contacts.filter(c=>c&&REGIONS.has(c.region??'unknown'));
  const contact=valid.reduce((m,c)=>Math.max(m,clamp(c.intensity)*clamp(c.confidence)),0);
  const coverage=clamp(input.coatCoverage??this.state.coatCoverage),hydration=clamp(input.skinHydration??this.state.skinHydration);
  const sensitivity=clamp(input.surfaceSensitivity??.5),arousal=clamp(input.arousal??0),cold=clamp(input.coldLoad??0),airflow=clamp(input.airflow??0);
  const lift=clamp(Math.max(arousal*.72,cold*.85));
  const furMotion=clamp(airflow*.55+clamp(input.bodyMotion??0)*.45);
  const dominant=[...valid].sort((a,b)=>clamp(b.intensity)*clamp(b.confidence)-clamp(a.intensity)*clamp(a.confidence))[0]?.region??'unknown';
  const targets={skinContact:contact,surfaceSensitivity:sensitivity,coatCoverage:coverage,follicleActivity:clamp(contact*.55+arousal*.2+lift*.25),furLift:lift,furMotion,skinHydration:hydration,thermalInsulation:clamp(coverage*.72+hydration*.08),regionalContact:contact,dominantRegion:dominant};
  const d=clamp(dt,0,.1);for(const key of Object.keys(targets)){if(key==='dominantRegion')this.state[key]=targets[key];else this.state[key]=smooth(this.state[key],targets[key],d,key==='surfaceSensitivity'?1.5:3);}
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state});}
 reset(){this.state={skinContact:0,surfaceSensitivity:.5,coatCoverage:.8,follicleActivity:0,furLift:0,furMotion:0,skinHydration:.7,thermalInsulation:.7,regionalContact:0,dominantRegion:'unknown'};return this.snapshot();}
}
