import test from "node:test";
import assert from "node:assert/strict";
import { CognitiveCatBrain } from "./cognitive-brain.js";

function brain(){
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
  return new CognitiveCatBrain();
}

test("reward updates the features from the action being rewarded",()=>{
  const b=brain();
  b.step(.016,{hunger:0,energy:90,curiosity:100,stress:0},{toy:1,novelty:.8});
  const playFeatures={...b.lastFeatures};
  assert.equal(b.lastAction,"play");
  b.step(.016,{hunger:100,energy:80,curiosity:0,stress:0},{food:1});
  const before=b.weights.play.curiosity;
  b.learn("play",1);
  assert.ok(b.weights.play.curiosity>before);
  assert.equal(b.featuresByAction.play.curiosity,playFeatures.curiosity);
});

test("reward and learned weights stay bounded",()=>{
  const b=brain();
  b.step(.016,{hunger:0,energy:90,curiosity:100,stress:0},{toy:1});
  for(let i=0;i<100;i++)b.learn("play",100);
  assert.ok(b.values.play<=1&&b.values.play>=-1);
  for(const weight of Object.values(b.weights.play))assert.ok(weight<=2&&weight>=-1);
});

test("invalid actions do not change the model",()=>{
  const b=brain(),before=JSON.stringify(b.weights);
  b.learn("fly",1);
  assert.equal(JSON.stringify(b.weights),before);
});
