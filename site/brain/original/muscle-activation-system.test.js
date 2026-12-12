import test from "node:test";
import assert from "node:assert/strict";
import { MuscleActivationSystem } from "./muscle-activation-system.js";

test("all abstract muscle activations remain normalized",()=>{
  const system=new MuscleActivationSystem();
  const state=system.update({jointIntent:{spineFlex:4,forelimbDrive:-3,hindlimbDrive:2,headPitch:1,tailCounterbalance:-1},balance:0,urgency:1,recovery:1,gait:"run"},0.05);
  for(const value of Object.values(state)) assert.ok(value>=0&&value<=1);
});

test("activation rate limits sudden changes",()=>{
  const system=new MuscleActivationSystem({activationRate:2,coactivation:0});
  const state=system.update({jointIntent:{spineFlex:1,forelimbDrive:1,hindlimbDrive:-1},balance:1,gait:"walk"},0.02);
  for(const value of Object.values(state)) assert.ok(value<=0.0400001);
});

test("low balance increases stabilizing coactivation",()=>{
  const stable=new MuscleActivationSystem({coactivation:0});
  const unstable=new MuscleActivationSystem({coactivation:0});
  const input={jointIntent:{},gait:"idle",urgency:0,recovery:0};
  const a=stable.update({...input,balance:1},0.05);
  const b=unstable.update({...input,balance:0},0.05);
  assert.ok(b.axialFlexor>a.axialFlexor);
  assert.ok(b.headStabilizer>a.headStabilizer);
});

test("missing joint channels do not create phantom head or tail activation",()=>{\n  const system=new MuscleActivationSystem({activationRate:12,coactivation:0});\n  const state=system.update({jointIntent:{},balance:1,gait:"idle"},0.05);\n  assert.equal(state.headStabilizer,0);\n  assert.equal(state.tailStabilizer,0);\n});\n\ntest("neutral reset clears activation channels",()=>{
  const system=new MuscleActivationSystem();
  system.update({jointIntent:{spineFlex:1},balance:0,gait:"walk"},0.05);
  assert.ok(Object.values(system.neutral()).every(value=>value===0));
});
