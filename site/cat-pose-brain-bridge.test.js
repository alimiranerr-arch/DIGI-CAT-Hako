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


test("normalized pose records feed visual input using body-center landmarks",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push({kind,value})},{gain:2});
 const make=(time,shoulder,hip,confidence=.8)=>({subject_id:"cat-1",record_id:"frame-"+time,coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:shoulder,hip_center:hip,mean_visible_confidence:confidence}});
 const first=bridge.ingestPoseRecord(make(0,{x:.2,y:.2},{x:.2,y:.6}));
 const second=bridge.ingestPoseRecord(make(1,{x:.3,y:.2},{x:.3,y:.6}));
 assert.equal(first.available,true);
 assert.equal(second.available,true);
 assert.ok(Math.abs(second.speed-.1)<1e-9);
 assert.ok(Math.abs(second.visualIntensity-.16)<1e-9);
 assert.equal(second.recordId,"frame-1");
 assert.deepEqual(inputs.map(x=>x.kind),["visual","visual"]);
});

test("pose bridge falls back to one visible body landmark and rejects missing or invalid confidence",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const fallback=bridge.ingestPoseRecord({subject_id:"cat-a",coordinate_system:"image-normalized-0-to-1",timestamp_seconds:0,
  features:{shoulder_center:{x:.4,y:.5},hip_center:null,mean_visible_confidence:.5}});
 assert.equal(fallback.available,true);
 const missing=bridge.ingestPoseRecord({subject_id:"cat-a",coordinate_system:"image-normalized-0-to-1",timestamp_seconds:1,
  features:{shoulder_center:null,hip_center:null,mean_visible_confidence:.8}});
 assert.equal(missing.available,false);
 assert.equal(missing.reason,"missing-body-landmarks");
 const invalid=bridge.ingestPoseRecord({subject_id:"cat-a",coordinate_system:"image-normalized-0-to-1",timestamp_seconds:1,
  features:{shoulder_center:{x:.5,y:.5},mean_visible_confidence:1.2}});
 assert.equal(invalid.available,false);
 assert.equal(invalid.reason,"invalid-pose-confidence");
});

test("low confidence proportionally reduces visual input",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push(value)});
 bridge.ingest({subject_id:"a",timestamp_seconds:0,center:{x:0,y:0},confidence:1});
 const result=bridge.ingest({subject_id:"a",timestamp_seconds:1,center:{x:.2,y:0},confidence:.25});
 assert.ok(Math.abs(result.visualIntensity-.05)<1e-9);
 assert.equal(result.confidence,.25);
});


test("normalized pose ingestion requires the declared coordinate system",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const result=bridge.ingestPoseRecord({subject_id:"a",timestamp_seconds:0,
  features:{shoulder_center:{x:.2,y:.3},mean_visible_confidence:.8}});
 assert.equal(result.available,false);
 assert.equal(result.reason,"unsupported-coordinate-system");
});

test("normalized pose ingestion rejects landmarks outside the image bounds",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const result=bridge.ingestPoseRecord({subject_id:"a",timestamp_seconds:0,
  coordinate_system:"image-normalized-0-to-1",
  features:{shoulder_center:{x:1.2,y:.3},hip_center:{x:.4,y:.6},mean_visible_confidence:.8}});
 assert.equal(result.available,false);
 assert.equal(result.reason,"invalid-normalized-coordinate");
 assert.equal(bridge.previousBySubject.size,0);
});

test("normalized pose ingestion accepts boundary coordinates",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const result=bridge.ingestPoseRecord({subject_id:"a",timestamp_seconds:0,
  coordinate_system:"image-normalized-0-to-1",
  features:{shoulder_center:{x:0,y:1},mean_visible_confidence:.8}});
 assert.equal(result.available,true);
});


test("batch ingestion preserves order and reports accepted, rejected and motion totals",()=>{
 const inputs=[];
 const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push({kind,value})});
 const make=(subject,time,x,coordinate="image-normalized-0-to-1")=>({
  subject_id:subject,record_id:subject+"-"+time,coordinate_system:coordinate,timestamp_seconds:time,
  features:{shoulder_center:{x,y:.2},hip_center:{x,y:.6},mean_visible_confidence:.9}
 });
 const report=bridge.ingestPoseRecords([
  make("cat-a",0,.1),make("cat-a",1,.3),make("cat-b",0,.7),make("cat-c",0,.5,"pixels")
 ]);
 assert.equal(report.total,4);
 assert.equal(report.accepted,3);
 assert.equal(report.rejected,1);
 assert.equal(report.validMotion,1);
 assert.deepEqual(report.subjects,["cat-a","cat-b","cat-c"]);
 assert.deepEqual(report.results.map(result=>result.available),[true,true,true,false]);
 assert.equal(inputs.length,3);
});

test("empty pose batches return a zeroed report without changing bridge state",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const report=bridge.ingestPoseRecords([]);
 assert.deepEqual({total:report.total,accepted:report.accepted,rejected:report.rejected,validMotion:report.validMotion},
  {total:0,accepted:0,rejected:0,validMotion:0});
 assert.equal(bridge.samples,0);
 assert.equal(bridge.previousBySubject.size,0);
});

test("batch ingestion rejects non-array input clearly",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 assert.throws(()=>bridge.ingestPoseRecords(null),{name:"TypeError",message:"Pose batch must be an array"});
});


test("batch ingestion rejects a repeated source frame and subject before a second brain stimulus",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push({kind,value})});
 const make=(time)=>({subject_id:"cat-a",record_id:"frame-1",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 const report=bridge.ingestPoseRecords([make(0),make(1)]);
 assert.equal(report.accepted,1);
 assert.equal(report.rejected,1);
 assert.equal(report.results[1].reason,"duplicate-source-record-subject");
 assert.equal(inputs.length,1);
 assert.equal(bridge.samples,1);
});

test("same source frame remains valid for two different tracked subjects",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push(value)});
 const make=(subject,x)=>({subject_id:subject,record_id:"shared-frame",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:0,features:{shoulder_center:{x,y:.2},hip_center:{x,y:.6},mean_visible_confidence:.9}});
 const report=bridge.ingestPoseRecords([make("cat-a",.2),make("cat-b",.8)]);
 assert.equal(report.accepted,2);
 assert.equal(report.rejected,0);
 assert.equal(inputs.length,2);
});

test("an invalid record does not reserve its source frame and subject pair",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const invalid={subject_id:"cat-a",record_id:"frame-1",coordinate_system:"pixels",timestamp_seconds:0,
  features:{shoulder_center:{x:.2,y:.2},mean_visible_confidence:.9}};
 const valid={...invalid,coordinate_system:"image-normalized-0-to-1"};
 const report=bridge.ingestPoseRecords([invalid,valid]);
 assert.equal(report.accepted,1);
 assert.equal(report.rejected,1);
 assert.equal(report.results[1].available,true);
});


test("duplicate source frame and subject are rejected across separate batches",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:(kind,value)=>inputs.push(value)});
 const make=(time)=>({subject_id:"cat-a",record_id:"frame-shared",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 const first=bridge.ingestPoseRecords([make(0)]);
 const second=bridge.ingestPoseRecords([make(1)]);
 assert.equal(first.accepted,1);
 assert.equal(second.accepted,0);
 assert.equal(second.rejected,1);
 assert.equal(second.results[0].reason,"duplicate-source-record-subject");
 assert.equal(inputs.length,1);
 assert.equal(bridge.samples,1);
});

test("cross-batch source identity tracking remains separate for different subjects",()=>{
 const inputs=[];const bridge=new CatPoseBrainBridge({stimulate:()=>inputs.push(true)});
 const make=(subject,time)=>({subject_id:subject,record_id:"shared-frame",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 assert.equal(bridge.ingestPoseRecords([make("cat-a",0)]).accepted,1);
 assert.equal(bridge.ingestPoseRecords([make("cat-b",0)]).accepted,1);
 assert.equal(inputs.length,2);
});

test("reset for one subject clears only that subject's source identity history",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const make=(subject,time)=>({subject_id:subject,record_id:"frame-1",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make("cat-a",0),make("cat-b",0)]);
 bridge.reset("cat-a");
 assert.equal(bridge.ingestPoseRecords([make("cat-a",1)]).accepted,1);
 assert.equal(bridge.ingestPoseRecords([make("cat-b",1)]).rejected,1);
});

test("full reset clears source identity history for all subjects",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}});
 const make=(time)=>({subject_id:"cat-a",record_id:"frame-1",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make(0)]);
 bridge.reset();
 assert.equal(bridge.ingestPoseRecords([make(1)]).accepted,1);
});


test("source identity history stays within its configured global bound",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:2});
 const make=(id,time,subject="cat-a")=>({subject_id:subject,record_id:id,coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 assert.equal(bridge.ingestPoseRecords([make("frame-1",0),make("frame-2",1)]).accepted,2);
 assert.equal(bridge.trackedSourceRecordCount,2);
 assert.equal(bridge.ingestPoseRecords([make("frame-3",2)]).accepted,1);
 assert.equal(bridge.trackedSourceRecordCount,2);
 assert.equal(bridge.ingestPoseRecords([make("frame-2",3)]).rejected,1);
 // The oldest identity has left the bounded window and can be seen again.
 assert.equal(bridge.ingestPoseRecords([make("frame-1",4)]).accepted,1);
 assert.equal(bridge.trackedSourceRecordCount,2);
});

test("source identity history bound is shared across subjects",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:2});
 const make=(subject,id,time)=>({subject_id:subject,record_id:id,coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make("cat-a","a-1",0),make("cat-b","b-1",0)]);
 bridge.ingestPoseRecords([make("cat-a","a-2",1)]);
 assert.equal(bridge.trackedSourceRecordCount,2);
 assert.equal(bridge.ingestPoseRecords([make("cat-b","b-1",1)]).rejected,1);
 assert.equal(bridge.ingestPoseRecords([make("cat-a","a-1",2)]).accepted,1);
});

test("subject reset and reused identifiers do not let stale queue entries erase new history",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:2});
 const make=(time)=>({subject_id:"cat-a",record_id:"reused",coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make(0)]);
 bridge.reset("cat-a");
 bridge.ingestPoseRecords([make(1)]);
 bridge.ingestPoseRecords([{...make(2),record_id:"other"}]);
 assert.equal(bridge.ingestPoseRecords([make(3)]).rejected,1);
 assert.equal(bridge.trackedSourceRecordCount,2);
});

test("source identity history limit must be an integer from 1 to 100000",()=>{
 const brain={stimulate:()=>{}};
 assert.throws(()=>new CatPoseBrainBridge(brain,{maxTrackedSourceRecords:0}),RangeError);
 assert.throws(()=>new CatPoseBrainBridge(brain,{maxTrackedSourceRecords:1.5}),RangeError);
 assert.throws(()=>new CatPoseBrainBridge(brain,{maxTrackedSourceRecords:100001}),RangeError);
});


test("source history report exposes bounded counts, utilization and evictions",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:2});
 const make=(id,time,subject="cat-a")=>({subject_id:subject,record_id:id,coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:time,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make("frame-1",0),make("frame-2",1,"cat-b")]);
 let report=bridge.getSourceRecordHistoryReport();
 assert.equal(report.schema,"digicat-pose-source-history-report-1.0");
 assert.equal(report.limit,2);
 assert.equal(report.trackedRecords,2);
 assert.equal(report.subjectCount,2);
 assert.equal(report.utilization,1);
 assert.equal(report.evictions,0);
 assert.equal(report.withinLimit,true);
 assert.equal(report.consistent,true);
 assert.deepEqual(report.issues,[]);
 assert.equal(Object.isFrozen(report),true);
 assert.equal(Object.isFrozen(report.issues),true);
 bridge.ingestPoseRecords([make("frame-3",2)]);
 report=bridge.getSourceRecordHistoryReport();
 assert.equal(report.trackedRecords,2);
 assert.equal(report.subjectCount,2);
 assert.equal(report.evictions,1);
 assert.equal(report.utilization,1);
 assert.equal(report.consistent,true);
 bridge.reset("cat-a");
 report=bridge.getSourceRecordHistoryReport();
 assert.equal(report.trackedRecords,1);
 assert.equal(report.subjectCount,1);
 assert.equal(report.consistent,true);
 bridge.reset();
 report=bridge.getSourceRecordHistoryReport();
 assert.equal(report.trackedRecords,0);
 assert.equal(report.subjectCount,0);
 assert.equal(report.evictions,0);
 assert.equal(report.utilization,0);
 assert.equal(report.consistent,true);
});

test("source history report stays consistent during repeated FIFO eviction and queue compaction",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:1});
 const records=Array.from({length:2500},(_,i)=>({subject_id:"cat-a",record_id:"frame-"+i,
  coordinate_system:"image-normalized-0-to-1",timestamp_seconds:i,
  features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}}));
 const batch=bridge.ingestPoseRecords(records);
 const report=bridge.getSourceRecordHistoryReport();
 assert.equal(batch.accepted,2500);
 assert.equal(report.trackedRecords,1);
 assert.equal(report.evictions,2499);
 assert.equal(report.withinLimit,true);
 assert.equal(report.consistent,true);
 assert.ok(report.queuedEntries<=1025);
 assert.deepEqual(report.issues,[]);
});
