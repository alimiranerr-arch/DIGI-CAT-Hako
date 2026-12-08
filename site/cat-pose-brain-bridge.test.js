import test from "node:test";
import assert from "node:assert/strict";
import { CatPoseBrainBridge } from "./cat-pose-brain-bridge.js";

test("pose bridge sends bounded visual motion and keeps subjects separate",()=>{
 const inputs=[]; const brain={stimulate:(kind,value)=>inputs.push({kind,value})};
 const bridge=new CatPoseBrainBridge(brain,{gain:2});
 const a=bridge.ingest({subject_id:"cat-a",timestamp_seconds:0,center:{x:.1,y:.2}});
 const b=bridge.ingest({subject_id:"cat-b",timestamp_seconds:0,center:{x:.8,y:.2}});
 const c=bridge.ingest({subject_id:"cat-a",timestamp_seconds:1,center:{x:.4,y:.2}});
 assert.equal(a.validMotion,false); assert.equal(b.validMotion,false); assert.equal(c.validMotion,true);
 assert.equal(inputs.length,3); assert.ok(inputs.every(x=>x.kind==="visual"&&x.value>=0&&x.value<=1));
 assert.ok(Math.abs(c.visualIntensity-.6)<1e-9);
});
test("invalid records do not stimulate brain",()=>{
 let calls=0; const bridge=new CatPoseBrainBridge({stimulate:()=>calls++});
 assert.equal(bridge.ingest({subject_id:"x"}).available,false); assert.equal(calls,0);
});
test("reset clears one cat or all cats",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 bridge.ingest({subject_id:"a",timestamp_seconds:0,center:{x:0,y:0}});
 bridge.reset("a");
 assert.equal(bridge.previousBySubject.has("a"),false);
});


test("duplicate and out-of-order frames are rejected without rewinding the baseline",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push({kind,value})});
 bridge.ingest({subject_id:"cat-a",timestamp_seconds:2,center:{x:.2,y:.2}});
 const duplicate=bridge.ingest({subject_id:"cat-a",timestamp_seconds:2,center:{x:.9,y:.9}});
 const older=bridge.ingest({subject_id:"cat-a",timestamp_seconds:1,center:{x:.8,y:.8}});
 const next=bridge.ingest({subject_id:"cat-a",timestamp_seconds:3,center:{x:.3,y:.2}});
 assert.equal(duplicate.available,false);
 assert.equal(older.available,false);
 assert.equal(duplicate.reason,"non-increasing-timestamp");
 assert.equal(older.reason,"non-increasing-timestamp");
 assert.equal(next.available,true);
 assert.ok(Math.abs(next.speed-.1)<1e-9);
 assert.equal(inputs.length,2);
 assert.equal(bridge.rejectedOutOfOrder,2);
});

test("long gaps reset the motion baseline without creating a speed spike",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push(value),maxGapSeconds:1});
 bridge.ingest({subject_id:"cat-a",timestamp_seconds:0,center:{x:0,y:0}});
 const gap=bridge.ingest({subject_id:"cat-a",timestamp_seconds:5,center:{x:1,y:1}});
 const next=bridge.ingest({subject_id:"cat-a",timestamp_seconds:5.5,center:{x:1.1,y:1}});
 assert.equal(gap.validMotion,false);
 assert.equal(gap.visualIntensity,0);
 assert.equal(next.validMotion,true);
 assert.ok(Math.abs(next.speed-.2)<1e-9);
 assert.equal(inputs.length,3);
});
