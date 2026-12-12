import test from "node:test";
import assert from "node:assert/strict";
import { CatPredictiveLearningSystem } from "./brain/original/cat-predictive-learning-system.js";

test("predictive learning starts with no unsupported confidence",()=>{
 const system=new CatPredictiveLearningSystem();
 const result=system.predict("play",{targetType:"toy",distance:.2,novelty:.8});
 assert.equal(result.prediction,0);assert.equal(result.confidence,0);
});
test("successful outcomes improve a matching action-context prediction",()=>{
 const system=new CatPredictiveLearningSystem(),context={targetType:"toy",distance:.2,novelty:.8};
 system.observe("play",1,context);const result=system.predict("play",context);
 assert.ok(result.prediction>0);assert.ok(result.confidence>0);
});
test("different contexts keep separate outcome records",()=>{
 const system=new CatPredictiveLearningSystem();
 system.observe("play",1,{targetType:"toy",distance:.2});
 const result=system.predict("play",{targetType:"food",distance:.9});
 assert.equal(result.prediction,0);
});
test("record storage remains bounded",()=>{
 const system=new CatPredictiveLearningSystem();
 for(let i=0;i<90;i++)system.observe("explore",i%2?1:-1,{targetType:"item-"+i,distance:.2,novelty:i/90});
 assert.equal(system.snapshot().recordCount,64);
});
test("state can be exported and restored",()=>{
 const system=new CatPredictiveLearningSystem();system.observe("eat",.8,{targetType:"food",distance:.1});
 const restored=new CatPredictiveLearningSystem(system.exportState());
 assert.ok(restored.predict("eat",{targetType:"food",distance:.1}).prediction>0);
});
test("invalid actions do not create records",()=>{
 const system=new CatPredictiveLearningSystem();system.observe("attack",1,{});
 assert.equal(system.snapshot().recordCount,0);
});
