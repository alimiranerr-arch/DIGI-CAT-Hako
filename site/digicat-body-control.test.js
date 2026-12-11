import test from "node:test";
import assert from "node:assert/strict";
import {DigicatBodyControlAPI} from "./digicat-body-control.js";

function makeBone(name){
  return {isBone:true,name,rotation:{x:0,y:0,z:0,order:"XYZ",clone(){return {...this};},set(x,y,z,order){Object.assign(this,{x,y,z,order});}}};
}
function makeRoot(bones){return {traverse(fn){bones.forEach(fn);}};}

test("binds rig bones and reports independently controllable body groups",()=>{
 const bones=["Head","Neck","Ear.L","Ear.R","Tail1","ForeLeg.L","HindLeg.R","Jaw"].map(makeBone);
 const api=new DigicatBodyControlAPI({root:makeRoot(bones),mode:"advanced"});
 const report=api.getRigReport();
 assert.equal(report.boneCount,8);
 assert.equal(report.groups.head,1);
 assert.equal(report.groups.ears,2);
 assert.equal(report.groups.tail,1);
 assert.equal(report.groups.frontLegs,1);
 assert.equal(report.groups.hindLegs,1);
 assert.equal(report.groups.jaw,1);
});

test("advanced mode accepts bounded per-joint targets and updates rotations",()=>{
 const head=makeBone("Head");
 const api=new DigicatBodyControlAPI({root:makeRoot([head]),mode:"advanced"});
 assert.equal(api.setJointTarget("Head",{x:8,y:-8,z:.5}).accepted,true);
 assert.equal(api.update(.1),1);
 assert.ok(head.rotation.x>0&&head.rotation.x<=.55);
 assert.ok(head.rotation.y<0&&head.rotation.y>=-.55);
 assert.ok(head.rotation.z>0);
});

test("basic mode refuses direct joint commands and selects a prepared clip",()=>{
 const api=new DigicatBodyControlAPI({actions:{Idle:{},Walk:{},Sleep:{}},mode:"basic"});
 assert.equal(api.setJointTarget("Head",{x:.5}).reason,"advanced-mode-required");
 assert.equal(api.selectBasicClip({sleeping:true}),"Sleep");
 assert.equal(api.selectBasicClip({moving:true}),"Walk");
});

test("brain signals create real-time targets in advanced mode",()=>{
 const head=makeBone("Head"),ear=makeBone("Ear.L"),tail=makeBone("Tail1");
 const api=new DigicatBodyControlAPI({root:makeRoot([head,ear,tail]),mode:"advanced"});
 const result=api.applyBrainSignals({fear:.8,alertness:.9,playfulness:.4,lookDirection:-.5},.1);
 assert.equal(result.applied,true);
 assert.ok(head.rotation.x>0);
 assert.ok(ear.rotation.x>0);
 assert.ok(tail.rotation.z>0);
});

test("unknown joints and modes are rejected clearly",()=>{
 const api=new DigicatBodyControlAPI({root:makeRoot([])});
 assert.equal(api.setJointTarget("missing",{x:1}).reason,"advanced-mode-required");
 assert.throws(()=>api.setMode("turbo"),RangeError);
 api.setMode("advanced");
 assert.equal(api.setJointTarget("missing",{x:1}).reason,"unknown-joint");
});

test("advanced mode exposes independent eye and whisker joint groups",()=>{
 const eye=makeBone("Eye.L"),whisker=makeBone("Whisker.R");
 const api=new DigicatBodyControlAPI({root:makeRoot([eye,whisker]),mode:"advanced"});
 const report=api.getRigReport();
 assert.equal(report.groups.eyes,1);
 assert.equal(report.groups.whiskers,1);
 api.applyBrainSignals({curiosity:.8,fear:.4,eyeYaw:.5,whiskerSpread:.7},.1);
 assert.notEqual(eye.rotation.y,0);
 assert.notEqual(whisker.rotation.z,0);
});

test("basic mode crossfades between selected animation actions",()=>{
 const calls=[];
 const action=name=>({name,play(){calls.push(name+":play");},fadeIn(){calls.push(name+":in");},fadeOut(){calls.push(name+":out");},reset(){calls.push(name+":reset");}});
 const idle=action("idle"),walk=action("walk");
 const api=new DigicatBodyControlAPI({actions:{idle,walk},mode:"basic"});
 assert.equal(api.playBasicClip({moving:false}),"idle");
 assert.equal(api.playBasicClip({moving:true}),"walk");
 assert.deepEqual(calls,["idle:reset","idle:in","idle:play","idle:out","walk:reset","walk:in","walk:play"]);
});

test("basic mode keeps locomotion active until the cat reaches its rest or food target",()=>{
 const api=new DigicatBodyControlAPI({actions:{Idle:{},Walk:{},Sleep:{},Eat:{}},mode:"basic"});
 assert.equal(api.selectBasicClip({action:"rest",moving:true}),"Walk");
 assert.equal(api.selectBasicClip({action:"eat",moving:true}),"Walk");
 assert.equal(api.selectBasicClip({action:"rest",moving:false,sleeping:true}),"Sleep");
 assert.equal(api.selectBasicClip({action:"eat",moving:false,eating:true}),"Eat");
});
