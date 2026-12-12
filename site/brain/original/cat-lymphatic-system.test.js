import test from "node:test";
import assert from "node:assert/strict";
import {CatLymphaticSystem} from "./cat-lymphatic-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("lymphatic outputs stay normalized",()=>{const m=new CatLymphaticSystem();for(let i=0;i<120;i++)m.update({tissueFluid:1,circulationFlow:1,movement:1,hydration:1,immuneActivity:1,inflammationCue:1,stress:1},.1);assert.equal(bounded(m.snapshot()),true);});
test("movement and circulation improve drainage cues",()=>{const m=new CatLymphaticSystem();for(let i=0;i<120;i++)m.update({circulationFlow:1,movement:1,hydration:1,inflammationCue:0},.1);assert.ok(m.snapshot().drainageEfficiency>.75);assert.ok(m.snapshot().lymphReturnCue>.55);});
test("inflammation and tissue fluid raise lymphatic load",()=>{const m=new CatLymphaticSystem();for(let i=0;i<120;i++)m.update({tissueFluid:1,inflammationCue:1,immuneActivity:.8,circulationFlow:.1,movement:0},.1);assert.ok(m.snapshot().lymphaticLoad>.5);});
test("immune activity increases immune traffic cue",()=>{const m=new CatLymphaticSystem();for(let i=0;i<120;i++)m.update({immuneActivity:1,inflammationCue:.5},.1);assert.ok(m.snapshot().immuneTrafficCue>.7);});
test("invalid inputs remain bounded and reset restores baseline",()=>{const m=new CatLymphaticSystem();m.update({tissueFluid:NaN,circulationFlow:Infinity,movement:-3},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.tissueFluidLoad,.25);assert.equal(s.lymphaticLoad,0);});
