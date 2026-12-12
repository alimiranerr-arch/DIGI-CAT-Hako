import test from "node:test";
import assert from "node:assert/strict";
import { CatVisualPerceptionSystem } from "./cat-visual-perception-system.js";

test("normalizes detected objects and caps object count",()=>{
  const system=new CatVisualPerceptionSystem();
  const detections=Array.from({length:40},(_,i)=>({id:i,type:"toy",confidence:1,distance:.3,box:{x:.2,y:.2,width:.3,height:.3}}));
  const state=system.update(detections,.05);
  assert.equal(state.objectCount,32);
  assert.ok(state.objects.every(o=>o.x>=0&&o.x<=1&&o.width>=0&&o.width<=1));
});

test("near confident obstacles raise obstacle cue",()=>{
  const system=new CatVisualPerceptionSystem();
  const state=system.update([{type:"obstacle",confidence:1,distance:.1,x:.2,y:.2,width:.3,height:.3}],.1);
  assert.ok(state.obstacleCue>0);
});

test("moving objects contribute to motion level",()=>{
  const system=new CatVisualPerceptionSystem();
  const still=system.update([{type:"unknown",confidence:1,distance:.5,velocityX:0,velocityY:0}],.1);
  const moving=system.update([{type:"unknown",confidence:1,distance:.5,velocityX:1,velocityY:0}],.1);
  assert.ok(moving.motionLevel>still.motionLevel);
});

test("target classes contribute attention and target cue",()=>{
  const system=new CatVisualPerceptionSystem();
  const state=system.update([{type:"toy",confidence:.9,distance:.2,box:{x:.4,y:.3,width:.2,height:.2}}],.1);
  assert.ok(state.targetCue>0);
  assert.equal(state.nearestType,"toy");
  assert.ok(state.attentionX>.4&&state.attentionX<.7);
});

test("invalid data is bounded and reset clears state",()=>{
  const system=new CatVisualPerceptionSystem();
  const state=system.update([{type:"not-a-type",confidence:Infinity,distance:NaN,x:Infinity,width:9}],100);
  assert.ok(state.objects.every(o=>[o.confidence,o.distance,o.x,o.width].every(v=>v>=0&&v<=1)));
  const reset=system.reset();
  assert.equal(reset.objectCount,0);
  assert.equal(reset.visualActivity,0);
});
