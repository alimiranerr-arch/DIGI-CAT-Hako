import test from "node:test";
import assert from "node:assert/strict";
import {adaptCrCdActionAnnotation,getCrCdRecordingSessionId,validateCatObservationSplit,validateCatObservationDataset,evaluateCatObservationDataset} from "./cat-empirical-validation.js";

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


test("observation validator reports missing model inputs without disguising them as measured values",()=>{
  const dataset={
    species:"Felis catus",sourceTitle:"fixture",sourceUrl:"https://example.org",license:"CC0",
    observationMethod:"test",observer:"test",
    records:[{id:"partial",observedAction:"eat",state:{hunger:50},near:{food:1},stimuli:{visual:.5}}]
  };
  const result=validateCatObservationDataset(dataset);
  assert.equal(result.valid,true);
  assert.ok(result.warnings.some(warning=>warning.includes("state.energy is missing")));
  assert.ok(result.warnings.some(warning=>warning.includes("near.toy is missing")));
  assert.ok(result.warnings.some(warning=>warning.includes("stimuli.smell is missing")));
});

test("observation validator keeps warnings and provenance fields stable for malformed input",()=>{
  const result=validateCatObservationDataset(null);
  assert.equal(result.valid,false);
  assert.deepEqual(result.warnings,[]);
  assert.equal(result.recordCount,0);
  assert.equal(result.provenance,null);
});


test("balanced accuracy averages only classes represented in the observed sample",()=>{
  class FixedBrain {
    step(){return "eat";}
  }
  const dataset={
    species:"Felis catus",sourceTitle:"fixture",sourceUrl:"https://example.org",license:"CC0",
    observationMethod:"synthetic unit-test fixture",observer:"test",
    records:[
      {id:"e1",observedAction:"eat",state:{},near:{},stimuli:{}},
      {id:"e2",observedAction:"eat",state:{},near:{},stimuli:{}},
      {id:"r1",observedAction:"rest",state:{},near:{},stimuli:{}}
    ]
  };
  const result=evaluateCatObservationDataset(FixedBrain,dataset);
  assert.equal(result.metrics.balancedAccuracy,0.5);
  assert.equal(result.metrics.balancedAccuracyClassCount,2);
  assert.deepEqual(result.metrics.unsupportedClasses,["play","explore"]);
  assert.equal(result.metrics.macroF1,0.2);
});

test("evaluator reports unsupported model outputs instead of silently adding confusion-matrix classes",()=>{
  class InvalidBrain {
    step(){return "purr";}
  }
  const dataset={
    species:"Felis catus",sourceTitle:"fixture",sourceUrl:"https://example.org",license:"CC0",
    observationMethod:"synthetic unit-test fixture",observer:"test",
    records:[
      {id:"invalid-1",observedAction:"eat",state:{},near:{},stimuli:{}},
      {id:"invalid-2",observedAction:"rest",state:{},near:{},stimuli:{}}
    ]
  };
  const result=evaluateCatObservationDataset(InvalidBrain,dataset);
  assert.equal(result.metrics.invalidPredictionCount,2);
  assert.equal(result.invalidPredictions.length,2);
  assert.equal(result.results.every(row=>row.predictionValid===false&&row.correct===false),true);
  assert.deepEqual(Object.keys(result.metrics.confusionMatrix.eat),["eat","play","rest","explore","__invalid__"]);
  assert.equal(result.metrics.confusionMatrix.eat.eat,0);
  assert.equal(result.metrics.perClass.find(row=>row.action==="eat").support,1);
  assert.equal(result.metrics.perClass.find(row=>row.action==="eat").recall,0);
  assert.equal(result.metrics.confusionMatrix.eat.__invalid__,1);
  assert.equal(result.metrics.cohenKappa,0);
});
