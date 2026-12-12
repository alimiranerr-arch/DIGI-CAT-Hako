import test from "node:test";
import assert from "node:assert/strict";
import {CatScentCommunicationSystem} from "./cat-scent-communication-system.js";
test("outputs remain normalized and bounded",()=>{const s=new CatScentCommunicationSystem();const o=s.update({odorSamples:[{category:"cat_scent",confidence:4,intensity:2,novelty:1}]});for(const k of ["sniffAttention","investigateCue","foodInterest","socialRecognitionCue","familiarityCue","scentMemoryUpdate","cheekRubCue","avoidanceCue"])assert.ok(o[k]>=0&&o[k]<=1);});
test("food odor raises food interest",()=>{const s=new CatScentCommunicationSystem({smoothing:1});const o=s.update({odorSamples:[{category:"food",confidence:1,intensity:1,novelty:.7}]});assert.ok(o.foodInterest>0);assert.equal(o.behavior,"investigate-food");});
test("social scent raises social attention",()=>{const s=new CatScentCommunicationSystem();const o=s.update({odorSamples:[{category:"cat_scent",confidence:1,intensity:1,novelty:.2}]});assert.ok(o.socialRecognitionCue>0);});
test("cautious category cue selects avoidance label",()=>{const s=new CatScentCommunicationSystem({smoothing:1});const o=s.update({odorSamples:[{category:"smoke_like",confidence:1,intensity:1}]});assert.equal(o.behavior,"avoid-category");});
test("sample count is capped and reset clears state",()=>{const s=new CatScentCommunicationSystem();s.update({odorSamples:Array.from({length:40},()=>({category:"unknown",confidence:1,intensity:1}))});assert.equal(s.snapshot().sampleCount,24);s.reset();assert.equal(s.snapshot().sampleCount,0);assert.equal(s.snapshot().behavior,"neutral");});
