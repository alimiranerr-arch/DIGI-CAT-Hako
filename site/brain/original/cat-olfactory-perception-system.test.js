import test from "node:test";
import assert from "node:assert/strict";
import { CatOlfactoryPerceptionSystem } from "./cat-olfactory-perception-system.js";

test("normalizes samples and caps input count",()=>{
  const system=new CatOlfactoryPerceptionSystem();
  const state=system.update(Array.from({length:40},(_,i)=>({id:i,type:"food",confidence:1,intensity:.7,distance:.2,novelty:.4})),.1);
  assert.equal(state.sampleCount,24);
  assert.ok(state.samples.every(item=>item.intensity>=0&&item.intensity<=1));
});

test("food scent raises food cue",()=>{
  const state=new CatOlfactoryPerceptionSystem().update([{type:"food",confidence:1,intensity:1,distance:.2}],.1);
  assert.ok(state.foodCue>0);
  assert.equal(state.dominantType,"food");
});

test("social and environmental scent cues stay distinct",()=>{
  const state=new CatOlfactoryPerceptionSystem().update([{type:"cat_scent",confidence:1,intensity:.8},{type:"outdoor",confidence:1,intensity:.6}],.1);
  assert.ok(state.socialScentCue>0);
  assert.ok(state.environmentCue>0);
});

test("unknown labels and invalid numbers remain bounded",()=>{
  const state=new CatOlfactoryPerceptionSystem().update([{type:"unrecognized",confidence:Infinity,intensity:NaN,distance:Infinity,directionX:Infinity,novelty:NaN}],.1);
  assert.equal(state.dominantType,"unknown");
  assert.ok(state.samples.every(item=>[item.confidence,item.intensity,item.distance,item.directionX,item.novelty].every(Number.isFinite)));
});

test("reset clears scent state",()=>{
  const system=new CatOlfactoryPerceptionSystem();
  system.update([{type:"smoke_like",confidence:1,intensity:1}],.1);
  const state=system.reset();
  assert.equal(state.sampleCount,0);
  assert.equal(state.olfactoryActivity,0);
});
