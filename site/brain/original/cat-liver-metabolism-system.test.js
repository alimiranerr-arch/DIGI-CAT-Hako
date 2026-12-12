import test from "node:test";
import assert from "node:assert/strict";
import {CatLiverMetabolismSystem} from "./cat-liver-metabolism-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all hepatic processing cues remain normalized",()=>{const m=new CatLiverMetabolismSystem();for(let i=0;i<100;i++)m.update({absorbedNutrients:1,energyReserve:1,activity:1,hydration:0,stress:1,fasting:1},.1);assert.equal(bounded(m.snapshot()),true);});
test("absorbed nutrients raise processing and storage cues",()=>{const m=new CatLiverMetabolismSystem();for(let i=0;i<100;i++)m.update({absorbedNutrients:1,intestinalAbsorption:1,energyReserve:.9},.1);assert.ok(m.snapshot().nutrientProcessing>.65);assert.ok(m.snapshot().storageCue>.45);});
test("low energy and fasting increase mobilization cue",()=>{const m=new CatLiverMetabolismSystem();for(let i=0;i<100;i++)m.update({energyReserve:.1,fasting:1,activity:.7},.1);assert.ok(m.snapshot().mobilizationCue>.65);});
test("activity and stress increase processing load",()=>{const m=new CatLiverMetabolismSystem();for(let i=0;i<100;i++)m.update({absorbedNutrients:.8,activity:1,stress:1,hydration:.2},.1);assert.ok(m.snapshot().processingLoad>.5);});
test("invalid values remain bounded and reset restores baseline",()=>{const m=new CatLiverMetabolismSystem();m.update({absorbedNutrients:NaN,energyReserve:Infinity,hydration:-5},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.energyBuffer,.5);assert.equal(s.processingLoad,0);});
