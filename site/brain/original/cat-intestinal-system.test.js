import test from "node:test";
import assert from "node:assert/strict";
import {CatIntestinalSystem} from "./cat-intestinal-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all intestinal cues stay normalized",()=>{const m=new CatIntestinalSystem();for(let i=0;i<100;i++)m.update({foodIntake:1,digestionProgress:1,stomachFill:1,energyReserve:0,activity:1,hydration:1,stress:1},.1);assert.equal(bounded(m.snapshot()),true);});
test("digestion and hydration support motility",()=>{const m=new CatIntestinalSystem();for(let i=0;i<100;i++)m.update({digestionProgress:1,hydration:1,rest:1,stress:0},.1);assert.ok(m.snapshot().motility>.45);});
test("food and digestion increase absorption cue",()=>{const m=new CatIntestinalSystem();for(let i=0;i<100;i++)m.update({foodIntake:1,digestionProgress:1,stomachFill:1},.1);assert.ok(m.snapshot().absorptionCue>.7);});
test("stress and low hydration reduce digestive comfort",()=>{const m=new CatIntestinalSystem();for(let i=0;i<100;i++)m.update({stress:1,hydration:0,stomachFill:1},.1);assert.ok(m.snapshot().digestiveComfort<.6);});
test("invalid inputs remain bounded and reset restores baseline",()=>{const m=new CatIntestinalSystem();m.update({foodIntake:NaN,digestionProgress:Infinity,hydration:-5},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.transitProgress,0);assert.equal(s.digestiveComfort,.8);});
