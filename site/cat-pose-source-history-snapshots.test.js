import test from "node:test";
import assert from "node:assert/strict";
import {CatPoseBrainBridge} from "./cat-pose-brain-bridge.js";
import {
 CAT_POSE_SOURCE_HISTORY_SNAPSHOT_SCHEMA,
 createCatPoseSourceHistorySnapshot,
 auditCatPoseSourceHistorySnapshot,
 exportCatPoseSourceHistorySnapshot,
 compareCatPoseSourceHistorySnapshots
} from "./cat-pose-source-history-snapshots.js";

function reportFor({limit=10,trackedRecords=2,subjectCount=1,queuedEntries=2,evictions=0}={}) {
 return {schema:"digicat-pose-source-history-report-1.0",limit,trackedRecords,subjectCount,queuedEntries,evictions,
  utilization:trackedRecords/limit,withinLimit:true,consistent:true,issues:[]};
}
function snapshot(id,time,report=reportFor()) {
 return createCatPoseSourceHistorySnapshot(report,{snapshotId:id,capturedAt:time});
}

test("bridge history report can be captured as an immutable JSON-safe snapshot",()=>{
 const bridge=new CatPoseBrainBridge({stimulate:()=>{}},{maxTrackedSourceRecords:4});
 const make=(id,subject)=>({record_id:id,subject_id:subject,coordinate_system:"image-normalized-0-to-1",
  timestamp_seconds:0,features:{shoulder_center:{x:.2,y:.2},hip_center:{x:.2,y:.6},mean_visible_confidence:.9}});
 bridge.ingestPoseRecords([make("f1","a"),make("f2","b")]);
 const captured=createCatPoseSourceHistorySnapshot(bridge.getSourceRecordHistoryReport(),
  {snapshotId:"capture-001",capturedAt:"2026-12-08T12:00:00.000Z"});
 assert.equal(captured.schema,CAT_POSE_SOURCE_HISTORY_SNAPSHOT_SCHEMA);
 assert.equal(captured.report.trackedRecords,2);
 assert.equal(captured.report.subjectCount,2);
 assert.equal(auditCatPoseSourceHistorySnapshot(captured).valid,true);
 assert.equal(JSON.parse(exportCatPoseSourceHistorySnapshot(captured)).snapshotId,"capture-001");
 assert.equal(Object.isFrozen(captured),true);
 assert.equal(Object.isFrozen(captured.report),true);
});

test("snapshot creation requires an identity and canonical UTC time",()=>{
 assert.throws(()=>snapshot("", "2026-12-08T12:00:00.000Z"),{name:"TypeError"});
 assert.throws(()=>snapshot("x", "2026-12-08T12:00:00Z"),{name:"TypeError"});
 assert.throws(()=>snapshot("x", "2026-02-30T12:00:00.000Z"),{name:"TypeError"});
});

test("snapshot creation rejects inconsistent runtime reports",()=>{
 const bad={...reportFor(),trackedRecords:12};
 assert.throws(()=>snapshot("x","2026-12-08T12:00:00.000Z",bad),{name:"RangeError"});
 const inconsistent={...reportFor(),consistent:false};
 assert.throws(()=>snapshot("x","2026-12-08T12:00:00.000Z",inconsistent),{name:"TypeError"});
});

test("snapshot audit detects tampering and unsupported schemas",()=>{
 const original=snapshot("a","2026-12-08T12:00:00.000Z");
 const tampered={...original,report:{...original.report,evictions:99}};
 assert.equal(auditCatPoseSourceHistorySnapshot(tampered).valid,false);
 assert.ok(auditCatPoseSourceHistorySnapshot(tampered).errors.includes("fingerprint-mismatch"));
 const unknown={...original,schema:"other"};
 assert.ok(auditCatPoseSourceHistorySnapshot(unknown).errors.includes("unsupported-schema"));
});

test("export emits parseable JSON and refuses invalid snapshots",()=>{
 const original=snapshot("a","2026-12-08T12:00:00.000Z");
 const json=exportCatPoseSourceHistorySnapshot(original,{space:0});
 assert.deepEqual(JSON.parse(json),JSON.parse(JSON.stringify(original)));
 assert.throws(()=>exportCatPoseSourceHistorySnapshot({...original,snapshotId:""}),{name:"TypeError"});
 assert.throws(()=>exportCatPoseSourceHistorySnapshot(original,{space:11}),{name:"RangeError"});
});

test("snapshots compare software counters only when limits and time order match",()=>{
 const earlier=snapshot("a","2026-12-08T10:00:00.000Z",reportFor({trackedRecords:2,subjectCount:1,queuedEntries:2,evictions:1}));
 const later=snapshot("b","2026-12-08T11:00:00.000Z",reportFor({trackedRecords:5,subjectCount:2,queuedEntries:5,evictions:3}));
 const result=compareCatPoseSourceHistorySnapshots(earlier,later);
 assert.equal(result.comparable,true);
 assert.deepEqual(result.deltas,{trackedRecords:3,subjectCount:1,queuedEntries:3,evictions:2});
 assert.ok(Math.abs(result.utilizationDelta-.3)<1e-12);
});

test("snapshot comparison blocks duplicate IDs, reversed time and changed limits",()=>{
 const a=snapshot("a","2026-12-08T10:00:00.000Z");
 const sameId=snapshot("a","2026-12-08T11:00:00.000Z");
 assert.ok(compareCatPoseSourceHistorySnapshots(a,sameId).errors.includes("duplicate-snapshot-id"));
 assert.ok(compareCatPoseSourceHistorySnapshots(sameId,a).errors.includes("timestamps-not-increasing"));
 const differentLimit=snapshot("b","2026-12-08T11:00:00.000Z",reportFor({limit:20}));
 assert.ok(compareCatPoseSourceHistorySnapshots(a,differentLimit).errors.includes("different-history-limits"));
});
