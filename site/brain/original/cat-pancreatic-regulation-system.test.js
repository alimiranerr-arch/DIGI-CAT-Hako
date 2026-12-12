import test from "node:test";
import assert from "node:assert/strict";
import {CatPancreaticRegulationSystem} from "./cat-pancreatic-regulation-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all pancreatic regulation cues remain normalized",()=>{const m=new CatPancreaticRegulationSystem();for(let i=0;i<120;i++)m.update({glucoseAvailability:1,energyReserve:0,absorbedNutrients:1,activity:1,stress:1,fasting:1},.1);assert.equal(bounded(m.snapshot()),true);});
test("high glucose and nutrient absorption raise insulin-like response",()=>{const m=new CatPancreaticRegulationSystem();for(let i=0;i<120;i++)m.update({glucoseAvailability:1,absorbedNutrients:1,energyReserve:.8},.1);assert.ok(m.snapshot().insulinLikeResponse>.7);assert.ok(m.snapshot().glucoseUptakeCue>.55);});
test("low glucose, low energy and fasting raise glucagon-like response",()=>{const m=new CatPancreaticRegulationSystem();for(let i=0;i<120;i++)m.update({glucoseAvailability:0,energyReserve:0,fasting:1},.1);assert.ok(m.snapshot().glucagonLikeResponse>.7);assert.ok(m.snapshot().glucoseReleaseCue>.55);});
test("stress and metabolic demand increase regulation load",()=>{const m=new CatPancreaticRegulationSystem();for(let i=0;i<120;i++)m.update({glucoseAvailability:.1,energyReserve:.2,activity:1,stress:1,fasting:.8},.1);assert.ok(m.snapshot().regulationLoad>.45);});
test("invalid inputs remain bounded and reset restores baseline",()=>{const m=new CatPancreaticRegulationSystem();m.update({glucoseAvailability:NaN,energyReserve:Infinity,absorbedNutrients:-2},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.glucoseBalance,.5);assert.equal(s.regulationLoad,0);});
