import test from "node:test";
import assert from "node:assert/strict";
import { RespiratoryMotionSystem } from "./respiratory-motion-system.js";

test("respiratory output stays bounded and finite",()=>{
  const system=new RespiratoryMotionSystem();
  const state=system.update({activity:1,arousal:1,stress:1},0.05);
  assert.ok(Number.isFinite(state.rateHz)&&state.rateHz<=2);
  assert.ok(state.phase>=0&&state.phase<1);
  assert.ok(state.chestExpansion>=0&&state.chestExpansion<=1);
  assert.ok(state.amplitude>=0&&state.amplitude<=0.75);
});

test("activity and stress raise the abstract breathing rate",()=>{
  const system=new RespiratoryMotionSystem();
  const calm=system.update({activity:0,arousal:0,stress:0},0.01);
  const active=system.update({activity:1,arousal:1,stress:1},0.01);
  assert.ok(active.rateHz>calm.rateHz);
});

test("phase advances continuously and wraps safely",()=>{
  const system=new RespiratoryMotionSystem({restRateHz:1});
  const a=system.update({},0.05);
  const b=system.update({},0.05);
  assert.ok(b.phase>a.phase);
  assert.equal(b.breathing,"inhale");
});

test("reset restores neutral chest state",()=>{
  const system=new RespiratoryMotionSystem();
  system.update({activity:1,stress:1},0.05);
  const state=system.reset();
  assert.equal(state.phase,0);
  assert.equal(state.chestExpansion,0.5);
  assert.equal(state.amplitude,0);
});
