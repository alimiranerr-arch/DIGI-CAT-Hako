import test from "node:test";
import assert from "node:assert/strict";
import {adaptCrCdActionAnnotation,getCrCdRecordingSessionId,validateCatObservationSplit} from "./cat-empirical-validation.js";

test("CRCD recording session is derived from documented camera and recording timestamp",()=>{
  assert.equal(getCrCdRecordingSessionId("iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv"),"iPhone2_2023-03-20_09-57-57");
  assert.equal(getCrCdRecordingSessionId("not-a-crcd-filename.mkv"),null);
});

test("CRCD adapter preserves stable cat identity and adds recording session",()=>{
  const filename="iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv";
  const annotation={video_filename:filename,objects:{"1":{cat_identity:"Ghostbuster",action:"Eating",action_start_frame:2,action_end_frame:30}}};
  const features={[filename+"#1"]:{state:{hunger:50},near:{food:1},stimuli:{visual:0.2}}};
  const result=adaptCrCdActionAnnotation(annotation,features);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].catIdentity,"Ghostbuster");
  assert.equal(result.records[0].sessionId,"iPhone2_2023-03-20_09-57-57");
  assert.equal(result.records[0].observedAction,"eat");
});

test("CRCD adapter excludes records without cat identity or measured model features",()=>{
  const filename="iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv";
  const result=adaptCrCdActionAnnotation({video_filename:filename,objects:{
    "1":{action:"Eating"},
    "2":{cat_identity:"Clover",action:"Eating"}
  }},{});
  assert.equal(result.records.length,0);
  assert.equal(result.excluded.length,2);
});

test("split validator detects shared CRCD cat identities and recording sessions",()=>{
  const train=[{id:"a",catIdentity:"Ghostbuster",sessionId:"cam-a"}];
  const heldOut=[{id:"b",catIdentity:"Ghostbuster",sessionId:"cam-a"}];
  const result=validateCatObservationSplit(train,heldOut);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(error=>error.includes("cat identities")));
  assert.ok(result.errors.some(error=>error.includes("recording sessions")));
});
