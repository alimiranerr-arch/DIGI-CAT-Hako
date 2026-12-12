import test from "node:test";
import assert from "node:assert/strict";
import {CatVocalizationSystem} from "./cat-vocalization-system.js";
test("comfort selects a purr cue",()=>{const r=new CatVocalizationSystem({smoothing:1}).update({comfort:.95,energy:.8,stress:0},.016);assert.equal(r.vocalization,"purr-cue");assert.ok(r.intensity>0);});
test("fear selects a defensive vocal cue",()=>{const r=new CatVocalizationSystem({smoothing:1}).update({fear:.8,stress:.2},.016);assert.equal(r.vocalization,"hiss-growl-cue");});
test("needs can select a meow",()=>{const r=new CatVocalizationSystem({smoothing:1}).update({hunger:.9},.016);assert.equal(r.vocalization,"meow");assert.ok(r.urgency>0);});
test("all numeric outputs remain bounded",()=>{const r=new CatVocalizationSystem({smoothing:1}).update({fear:8,stress:8,hunger:8,thirst:8,playNeed:8,arousal:8},.016);for(const k of ["intensity","pitch","duration","urgency","breathSupport"])assert.ok(r[k]>=0&&r[k]<=1);});
test("reset returns silent state",()=>{const s=new CatVocalizationSystem();s.update({hunger:1},.016);const r=s.reset();assert.equal(r.vocalization,"silent");assert.equal(r.active,false);});