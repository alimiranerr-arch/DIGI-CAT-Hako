import test from "node:test";
import assert from "node:assert/strict";
import { CatProprioceptionSystem } from "./cat-proprioception-system.js";
const bounded=(s)=>["poseConfidence","bodyAwareness","headOrientation","spineFlexion","forelimbPose","hindlimbPose","tailPose","movementSense","limbSymmetry","poseNovelty"].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1);
test("accepts allowlisted joints and caps the input",()=>{
 const p=new CatProprioceptionSystem({smoothing:1,maxJoints:2});
 const s=p.update([{name:"head",position:.5,confidence:1},{name:"spine",position:-.4},{name:"unknown",position:1}],.016);
 assert.equal(s.jointCount,2); assert.equal(s.headOrientation,.5); assert.ok(bounded(s));
});
test("normalizes invalid and out-of-range values",()=>{
 const p=new CatProprioceptionSystem({smoothing:1});
 const s=p.update([{name:"tail",position:9,velocity:NaN,confidence:4},{name:"neck",position:"bad"}]);
 assert.ok(bounded(s)); assert.equal(s.tailPose,1); assert.equal(s.movementSense,0);
});
test("movement and pose novelty respond to changed joint metadata",()=>{
 const p=new CatProprioceptionSystem({smoothing:1});
 p.update([{name:"front_left_paw",position:0,velocity:.1}]);
 const s=p.update([{name:"front_left_paw",position:.8,velocity:.7}]);
 assert.equal(s.movementSense,.7); assert.equal(s.poseNovelty,.8);
});
test("paired limbs produce a bounded symmetry cue",()=>{
 const p=new CatProprioceptionSystem({smoothing:1});
 const s=p.update([{name:"front_left_paw",position:.2},{name:"front_right_paw",position:.2},{name:"hind_left_paw",position:0},{name:"hind_right_paw",position:1}]);
 assert.equal(s.limbSymmetry,.5);
});
test("reset clears state and prior pose history",()=>{
 const p=new CatProprioceptionSystem({smoothing:1});
 p.update([{name:"head",position:1}]); const reset=p.reset();
 assert.equal(reset.jointCount,0); assert.equal(reset.bodyAwareness,0);
 const next=p.update([{name:"head",position:0}]); assert.equal(next.poseNovelty,0);
});
