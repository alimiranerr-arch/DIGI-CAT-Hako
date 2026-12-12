import test from "node:test";
import assert from "node:assert/strict";
import { JointConstraintSystem } from "./joint-constraint-system.js";

test("joint-group outputs stay within normalized limits",()=>{
  const system=new JointConstraintSystem({limits:{headPitch:[-0.2,0.2]}});
  const state=system.update({posture:"lower-head",balance:0,urgency:1,locomotion:{gait:"run",speed:1,stride:0.72,gaitPhase:0.25,turn:Math.PI}},0.05);
  for(const value of Object.values(state)) assert.ok(value>=-1&&value<=1);
  assert.ok(state.headPitch<=0.2);
});

test("rate limiting prevents abrupt semantic joint changes",()=>{
  const system=new JointConstraintSystem({maxRate:2});
  const state=system.update({posture:"lower-head",balance:0,urgency:1,locomotion:{gait:"run",speed:1,stride:0.72,gaitPhase:0.25,turn:Math.PI}},0.02);
  for(const value of Object.values(state)) assert.ok(Math.abs(value)<=0.0400001);
});

test("invalid and missing inputs resolve to bounded neutral intent",()=>{
  const system=new JointConstraintSystem();
  const state=system.update({balance:NaN,urgency:Infinity,locomotion:{speed:NaN,turn:NaN}},0.05);
  for(const value of Object.values(state)) assert.ok(Number.isFinite(value)&&value>=-1&&value<=1);
});

test("neutral reset clears every semantic channel",()=>{
  const system=new JointConstraintSystem();
  system.update({posture:"lower-head",balance:0,urgency:1},0.05);
  assert.deepEqual(system.neutral(),{spineFlex:0,forelimbDrive:0,hindlimbDrive:0,headPitch:0,tailCounterbalance:0});
});
