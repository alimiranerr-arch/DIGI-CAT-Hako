import test from "node:test";
import assert from "node:assert/strict";
import {DigicatExpressionEngine} from "./digicat-expression-engine.js";

function makeMesh(dictionary,values){
 const influences=[...values];
 return {uuid:"face",morphTargetDictionary:dictionary,morphTargetInfluences:influences};
}
function makeRoot(meshes){return {traverse(fn){meshes.forEach(fn);}};}

test("discovers supported facial morph targets without requiring a specific rig",()=>{
 const mesh=makeMesh({EyeWide:0,EyeSquint:1,MouthOpen:2,WhiskersForward:3},[0,0,0,0]);
 const engine=new DigicatExpressionEngine({root:makeRoot([mesh])});
 const report=engine.getReport();
 assert.equal(report.morphTargetCount,4);
 assert.equal(report.channels.eyesWide,1);
 assert.equal(report.channels.eyesNarrow,1);
 assert.equal(report.channels.mouthOpen,1);
 assert.equal(report.channels.whiskersForward,1);
});

test("maps fear, curiosity and alertness into smoothed facial channels",()=>{
 const mesh=makeMesh({EyeWide:0,WhiskersForward:1},[0,0]);
 const engine=new DigicatExpressionEngine({root:makeRoot([mesh])});
 const result=engine.update({fear:.9,curiosity:.8,alertness:.7},.1);
 assert.equal(result.updated,2);
 assert.ok(mesh.morphTargetInfluences[0]>0);
 assert.ok(mesh.morphTargetInfluences[1]>0);
});

test("startle input creates a decaying reflex pulse",()=>{
 const mesh=makeMesh({EyeWide:0},[0]);
 const engine=new DigicatExpressionEngine({root:makeRoot([mesh]),reflexDecay:.2});
 engine.update({startle:1},.016);
 const peak=engine.getState().reflex;
 engine.update({startle:0},.1);
 assert.ok(peak>engine.getState().reflex);
 assert.ok(engine.getState().reflex>0);
});

test("models without facial morph targets remain safe and report the limitation",()=>{
 const engine=new DigicatExpressionEngine({root:makeRoot([])});
 assert.equal(engine.getReport().supported,false);
 assert.equal(engine.update({fear:1},.016).updated,0);
});

test("ignores invalid morph indices and preserves authored base influence",()=>{
 const mesh=makeMesh({EyeWide:0,Broken:5},[.2]);
 const engine=new DigicatExpressionEngine({root:makeRoot([mesh])});
 engine.update({fear:1},.1);
 assert.ok(mesh.morphTargetInfluences[0]>.2);
 assert.equal(engine.getReport().morphTargetCount,1);
});

test("supports explicit expression channels and clearing overrides",()=>{
 const mesh=makeMesh({EyeWide:0,EyeSquint:1},[0,0]);
 const engine=new DigicatExpressionEngine({root:makeRoot([mesh])});
 engine.setExpression("eyesWide",.9);
 engine.update({},.1);
 assert.ok(mesh.morphTargetInfluences[0]>.5);
 engine.clearExpressions();
 engine.update({relaxed:1},.1);
 assert.ok(mesh.morphTargetInfluences[1]>0);
 assert.throws(()=>engine.setExpression("madeUp",1),RangeError);
});
