import { CatAutonomicSystem } from "./cat-autonomic-system.js";

const assert=(condition,message)=>{if(!condition)throw new Error(message);};
const bounded=state=>Object.values(state).every(value=>Number.isFinite(value)&&value>=0&&value<=1);

export function runCatAutonomicSystemTests(){
  const system=new CatAutonomicSystem();
  const results=[];
  const test=(name,fn)=>{fn();results.push(name);};
  test("neutral state remains bounded",()=>assert(bounded(system.update({},.016)),"unbounded neutral output"));
  test("stress and fear increase sympathetic response",()=>{
    system.reset();const calm=system.update({stress:0,fear:0,safety:1},.1);
    const alert=system.update({stress:1,fear:1,threat:1,arousal:1},.1);
    assert(alert.sympatheticDrive>calm.sympatheticDrive,"sympathetic drive did not rise");
    assert(alert.pupilCue>calm.pupilCue,"pupil cue did not rise");
  });
  test("safety and recovery support parasympathetic response",()=>{
    system.reset();const alert=system.update({stress:1,fear:1,threat:1,safety:0},.1);
    const settled=system.update({stress:0,fear:0,threat:0,safety:1,recovery:1,relax:1},.1);
    assert(settled.parasympatheticDrive>alert.parasympatheticDrive,"recovery response did not rise");
    assert(settled.recoveryDrive>alert.recoveryDrive,"recovery drive did not rise");
  });
  test("invalid and extreme inputs remain bounded",()=>{
    const state=system.update({stress:Infinity,fear:-5,arousal:99,activity:NaN,energyReserve:Infinity},.1);
    assert(bounded(state),"invalid input escaped bounds");
  });
  test("reset restores deterministic baseline",()=>{
    const first=system.reset();const second=system.reset();
    assert(JSON.stringify(first)===JSON.stringify(second),"reset differs");
  });
  return results;
}
