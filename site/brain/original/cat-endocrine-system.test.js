import { CatEndocrineSystem } from "./cat-endocrine-system.js";
const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
export function runCatEndocrineSystemTests(){
 const system=new CatEndocrineSystem(),passed=[];
 const test=(name,fn)=>{fn();passed.push(name);};
 test("neutral outputs stay normalized",()=>assert(bounded(system.update({},.05)),"neutral output out of bounds"));
 test("stress inputs raise stress signal",()=>{system.reset();const calm=system.update({stress:0,fear:0},.1);const tense=system.update({stress:1,fear:1},.1);assert(tense.stressSignal>calm.stressSignal,"stress signal did not rise");});
 test("sleep pressure raises sleep signal",()=>{system.reset();const low=system.update({sleepPressure:0},.1);const high=system.update({sleepPressure:1,sleepQuality:0},.1);assert(high.sleepSignal>low.sleepSignal,"sleep signal did not rise");});
 test("feeding and energy support energy signal",()=>{system.reset();const low=system.update({energyReserve:.1,feeding:0},.1);const fed=system.update({energyReserve:1,feeding:1},.1);assert(fed.energySignal>low.energySignal,"energy signal did not rise");});
 test("invalid inputs remain bounded and reset is stable",()=>{assert(bounded(system.update({stress:Infinity,dayPhase:NaN,hydration:-3},.1)),"invalid input escaped bounds");const a=system.reset();const b=system.reset();assert(JSON.stringify(a)===JSON.stringify(b),"reset is not stable");});
 return passed;
}
