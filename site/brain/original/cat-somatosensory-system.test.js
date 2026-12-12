import test from "node:test";
import assert from "node:assert/strict";
import { CatSomatosensorySystem } from "./cat-somatosensory-system.js";

test("normalizes contacts and caps the input list",()=>{
  const state=new CatSomatosensorySystem().update(Array.from({length:50},(_,i)=>({id:i,site:"paw_front_left",type:"pressure",intensity:.8,confidence:1})),.1);
  assert.equal(state.contactCount,32);
  assert.ok(state.contacts.every(item=>item.intensity>=0&&item.intensity<=1));
});

test("separates pressure, vibration, texture and slip cues",()=>{
  const state=new CatSomatosensorySystem().update([{type:"pressure",intensity:.8,confidence:1},{type:"vibration",intensity:.5,confidence:1},{type:"texture",intensity:.6,confidence:1},{type:"slip",intensity:.7,confidence:1}],.1);
  assert.ok(state.pressure>0&&state.vibration>0&&state.textureCue>0&&state.slipCue>0);
});

test("whisker sides create a directional bias",()=>{
  const state=new CatSomatosensorySystem().update([{site:"whisker_left",type:"whisker_deflection",intensity:1,confidence:1},{site:"whisker_right",type:"whisker_deflection",intensity:.1,confidence:1}],.1);
  assert.ok(state.leftRightBias<0);
  assert.ok(state.whiskerActivity>0);
});

test("temperature and slip can raise protective attention",()=>{
  const state=new CatSomatosensorySystem().update([{type:"temperature",temperature:-1,confidence:1},{type:"slip",intensity:1,confidence:1}],.1);
  assert.ok(state.temperatureCue>0);
  assert.ok(state.protectiveAttention>0);
});

test("unknown labels and invalid values stay bounded; reset clears state",()=>{
  const system=new CatSomatosensorySystem();
  const state=system.update([{site:"secret",type:"unknown_kind",intensity:Infinity,confidence:NaN,temperature:Infinity,directionX:NaN}],.1);
  assert.equal(state.dominantSite,"unknown");
  assert.ok(state.contacts.every(item=>[item.intensity,item.confidence,item.temperature,item.directionX].every(Number.isFinite)));
  assert.equal(system.reset().contactCount,0);
});
