import test from "node:test";
import assert from "node:assert/strict";
import { CatSensorySystem, CAT_SENSORY_ATLAS } from "./cat-sensory-system.js";

test("all sensory channels are initialized and described",()=>{
  const system=new CatSensorySystem();
  const snapshot=system.snapshot();
  for(const channel of ["visual","auditory","touch","smell","balance","whiskers","temperature","taste","proprioception"]){
    assert.equal(snapshot.channels[channel],0);
    assert.ok(CAT_SENSORY_ATLAS[channel]);
  }
});

test("expanded channels respond to normalized input",()=>{
  const system=new CatSensorySystem();
  const result=system.step({whiskers:.8,temperature:.6,taste:.4,proprioception:1},.1);
  for(const channel of ["whiskers","temperature","taste","proprioception"]) assert.ok(result[channel]>0&&result[channel]<=1);
});

test("signals are smoothed rather than jumping directly",()=>{
  const system=new CatSensorySystem();
  const result=system.step({visual:1,whiskers:1},.016);
  assert.ok(result.visual>0&&result.visual<1);
  assert.ok(result.whiskers>0&&result.whiskers<1);
});

test("invalid and out-of-range inputs remain bounded",()=>{
  const system=new CatSensorySystem();
  const result=system.step({whiskers:Infinity,temperature:-4,taste:9,proprioception:NaN},.1);
  assert.ok(result.whiskers>=0&&result.whiskers<=1);
  assert.ok(result.temperature>=0&&result.temperature<=1);
  assert.ok(result.taste>=0&&result.taste<=1);
  assert.ok(result.proprioception>=0&&result.proprioception<=1);
});

test("unknown channels are ignored and total input count is tracked",()=>{
  const system=new CatSensorySystem();
  system.step({whiskers:.3,unknown:1},.05);
  assert.equal(system.snapshot().totalInputs,1);
  assert.equal(system.snapshot().channels.unknown,undefined);
});
