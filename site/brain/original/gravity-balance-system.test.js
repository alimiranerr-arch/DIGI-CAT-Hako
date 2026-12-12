import test from "node:test";
import assert from "node:assert/strict";
import { GravityBalanceSystem } from "./gravity-balance-system.js";

test("outputs remain finite and normalized",()=>{
  const s=new GravityBalanceSystem().update({tiltX:.2,tiltZ:-.1,angularMotion:.3,centerOfMassX:.2,supportMargin:.8},.05);
  for(const key of ["stability","tilt","angularMotion","supportMargin","recovery"]) assert.ok(Number.isFinite(s[key])&&s[key]>=0&&s[key]<=1,key);
  for(const key of ["centerOfMassX","centerOfMassZ","correctionX","correctionZ"]) assert.ok(Number.isFinite(s[key])&&s[key]>=-1&&s[key]<=1,key);
});

test("poor support and large tilt reduce stability",()=>{
  const system=new GravityBalanceSystem();
  const stable=system.update({},.05);
  const unstable=system.update({tiltX:.9,supportMargin:.1,contactConfidence:.2,angularMotion:.9},.05);
  assert.ok(unstable.stability<stable.stability);
  assert.ok(["cautious","recovering"].includes(unstable.status));
});

test("center-of-mass offset requests opposing correction",()=>{
  const s=new GravityBalanceSystem().update({centerOfMassX:.5,centerOfMassZ:-.4},.05);
  assert.ok(s.correctionX<0);
  assert.ok(s.correctionZ>0);
});

test("large and invalid time/input values are bounded",()=>{
  const s=new GravityBalanceSystem().update({tiltX:Infinity,centerOfMassZ:NaN,supportMargin:5},10);
  assert.ok(s.stability>=0&&s.stability<=1);
  assert.equal(s.centerOfMassZ,0);
  assert.ok(s.supportMargin<=1);
});

test("reset restores stable neutral state",()=>{
  const system=new GravityBalanceSystem();
  system.update({tiltX:.8,supportMargin:.1},.05);
  const s=system.reset();
  assert.equal(s.stability,1);
  assert.equal(s.recovery,0);
  assert.equal(s.status,"stable");
});
