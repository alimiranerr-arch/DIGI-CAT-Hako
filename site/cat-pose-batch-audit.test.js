import test from "node:test";
import assert from "node:assert/strict";
import {auditPoseBatchReport} from "./cat-pose-batch-audit.js";

const valid={total:3,accepted:2,rejected:1,validMotion:1,subjects:["a","b"],results:[
 {available:true,recordId:"frame-1",subjectId:"a",validMotion:false,visualIntensity:0},
 {available:true,recordId:"frame-2",subjectId:"a",validMotion:true,visualIntensity:.4},
 {available:false,subjectId:"b",reason:"missing-body-landmarks"}
]};
test("accepts a consistent bridge batch report",()=>{
 const result=auditPoseBatchReport(valid);
 assert.equal(result.valid,true);assert.deepEqual(result.issues,[]);
 assert.equal(result.subjectCount,2);
});
test("detects altered summary counters and subject list",()=>{
 const result=auditPoseBatchReport({...valid,accepted:9,subjects:["a"]});
 assert.equal(result.valid,false);
 assert.ok(result.issues.includes("accepted-mismatch"));
 assert.ok(result.issues.includes("subject-summary-mismatch"));
});
test("rejects accepted visual intensities outside the bounded range",()=>{
 const report=structuredClone(valid);report.results[1].visualIntensity=1.2;
 const result=auditPoseBatchReport(report);
 assert.ok(result.issues.includes("invalid-accepted-result"));
});
test("detects missing rejection reason and unknown result status",()=>{
 const report=structuredClone(valid);report.results[2]={available:false};
 const result=auditPoseBatchReport(report);
 assert.ok(result.issues.includes("rejection-reason-missing"));
});
test("handles malformed and empty reports",()=>{
 assert.equal(auditPoseBatchReport(null).valid,false);
 const empty=auditPoseBatchReport({total:0,accepted:0,rejected:0,validMotion:0,subjects:[],results:[]});
 assert.equal(empty.valid,true);
});

test("rejects accepted records without a source identifier",()=>{
 const report=structuredClone(valid);delete report.results[0].recordId;
 const result=auditPoseBatchReport(report);
 assert.ok(result.issues.includes("accepted-record-id-missing"));
});
test("detects duplicate accepted source record identifiers",()=>{
 const report=structuredClone(valid);
 report.results[0].recordId="same-frame";
 report.results[1].recordId="same-frame";
 const result=auditPoseBatchReport(report);
 assert.equal(result.valid,false);
 assert.ok(result.issues.includes("duplicate-accepted-record-subject-pair"));
});
test("does not treat rejected records as accepted duplicate identifiers",()=>{
 const report=structuredClone(valid);
 report.results[2].recordId="same-frame";
 report.results[0].recordId="same-frame";
 const result=auditPoseBatchReport(report);
 assert.equal(result.valid,true);
});

test("allows the same image frame for two different tracked subjects",()=>{
 const report={total:2,accepted:2,rejected:0,validMotion:0,subjects:["cat-a","cat-b"],results:[
  {available:true,recordId:"shared-frame-7",subjectId:"cat-a",validMotion:false,visualIntensity:0},
  {available:true,recordId:"shared-frame-7",subjectId:"cat-b",validMotion:false,visualIntensity:0}
 ]};
 const result=auditPoseBatchReport(report);
 assert.equal(result.valid,true);
 assert.deepEqual(result.issues,[]);
});
