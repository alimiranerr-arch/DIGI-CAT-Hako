import test from "node:test";
import assert from "node:assert/strict";
import { CenterOfMassEstimator } from "../site/brain/original/center-of-mass-estimator.js";

test("returns unavailable when no segment positions are supplied",()=>{
  const estimator=new CenterOfMassEstimator();
  const result=estimator.update({});
  assert.equal(result.available,false);
  assert.equal(result.segmentCount,0);
});

test("computes weighted normalized center from segment positions",()=>{
  const estimator=new CenterOfMassEstimator({segmentWeights:{torso:3,head:1}});
  const result=estimator.update({torso:{x:0,z:0},head:{x:1,z:1}});
  assert.equal(result.available,true);
  assert.equal(result.x,0.25);
  assert.equal(result.z,0.25);
  assert.equal(result.segmentCount,2);
});

test("confidence scales each segment contribution and output confidence",()=>{
  const estimator=new CenterOfMassEstimator({segmentWeights:{torso:1,head:1}});
  const result=estimator.update({torso:{x:-1,z:0,confidence:1},head:{x:1,z:0,confidence:0}});
  assert.equal(result.x,-1);
  assert.equal(result.confidence,0.5);
});

test("ignores invalid positions and non-positive weights",()=>{
  const estimator=new CenterOfMassEstimator({segmentWeights:{torso:1,head:-1}});
  const result=estimator.update({torso:{x:NaN,z:0},head:{x:1,z:1}});
  assert.equal(result.available,false);
});

test("clamps out-of-range normalized coordinates",()=>{
  const estimator=new CenterOfMassEstimator({segmentWeights:{torso:1}});
  const result=estimator.update({torso:{x:5,z:-5}});
  assert.equal(result.x,1);
  assert.equal(result.z,-1);
});
