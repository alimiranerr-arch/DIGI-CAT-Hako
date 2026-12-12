import test from "node:test";
import assert from "node:assert/strict";
import { CatVestibularSystem } from "./cat-vestibular-system.js";
const keys=["orientationConfidence","headPitch","headRoll","headYaw","angularMotion","linearMotion","turnCue","stabilizationCue","spatialOrientation","fallRiskCue"];
const bounded=s=>keys.every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1);
test("neutral input yields bounded low-motion orientation",()=>{
 const v=new CatVestibularSystem({smoothing:1});const s=v.update({confidence:1});
 assert.ok(bounded(s));assert.equal(s.angularMotion,0);assert.equal(s.stabilizationCue,0);assert.equal(s.spatialOrientation,1);
});
test("tilt and angular movement raise stabilization and fall-risk cues",()=>{
 const v=new CatVestibularSystem({smoothing:1});const s=v.update({pitch:.9,roll:.8,angularVelocityX:.9,angularVelocityY:.8,angularVelocityZ:.9,confidence:1});
 assert.ok(bounded(s));assert.ok(s.stabilizationCue>.5);assert.ok(s.fallRiskCue>.5);
});
test("linear acceleration and yaw contribute to motion cues",()=>{
 const v=new CatVestibularSystem({smoothing:1});const s=v.update({yaw:.8,angularVelocityY:.6,linearAccelerationX:.9,confidence:.8});
 assert.ok(bounded(s));assert.ok(s.turnCue>0);assert.ok(s.linearMotion>0);
});
test("invalid and out-of-range inputs remain bounded",()=>{
 const v=new CatVestibularSystem({smoothing:1});const s=v.update({pitch:99,roll:NaN,angularVelocityZ:"bad",confidence:5});
 assert.ok(bounded(s));assert.equal(s.headPitch,1);assert.equal(s.headRoll,0);assert.equal(s.orientationConfidence,1);
});
test("smoothing preserves continuity and reset clears state",()=>{
 const v=new CatVestibularSystem({smoothing:.5});v.update({pitch:1});const mid=v.snapshot();
 assert.ok(mid.headPitch>0&&mid.headPitch<1);const reset=v.reset();assert.equal(reset.headPitch,0);assert.equal(reset.fallRiskCue,0);
});
