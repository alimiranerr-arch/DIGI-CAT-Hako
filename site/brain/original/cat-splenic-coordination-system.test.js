import test from "node:test";
import assert from "node:assert/strict";
import {CatSplenicCoordinationSystem} from "./cat-splenic-coordination-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all splenic coordination cues stay normalized",()=>{const m=new CatSplenicCoordinationSystem();for(let i=0;i<120;i++)m.update({immuneLoad:1,defenseReadiness:1,inflammationSignal:1,circulationFlow:1,lymphTraffic:1,energyReserve:1,stress:1,challengeCue:1},.1);assert.equal(bounded(m.snapshot()),true);});
test("immune readiness and lymph traffic support surveillance",()=>{const m=new CatSplenicCoordinationSystem();for(let i=0;i<120;i++)m.update({defenseReadiness:1,circulationFlow:1,lymphTraffic:1},.1);assert.ok(m.snapshot().immuneSurveillance>.7);});
test("challenge and immune load raise mobilization and filtering load",()=>{const m=new CatSplenicCoordinationSystem();for(let i=0;i<120;i++)m.update({immuneLoad:1,inflammationSignal:.8,challengeCue:1,circulationFlow:.8},.1);assert.ok(m.snapshot().responseMobilization>.7);assert.ok(m.snapshot().filteringLoad>.7);});
test("energy and low stress support immune reserve and recovery",()=>{const m=new CatSplenicCoordinationSystem();for(let i=0;i<120;i++)m.update({energyReserve:1,stress:0,immuneLoad:0,inflammationSignal:0,defenseReadiness:.7},.1);assert.ok(m.snapshot().immuneReserve>.7);assert.ok(m.snapshot().recoverySupport>.7);});
test("invalid values remain bounded and reset restores baseline",()=>{const m=new CatSplenicCoordinationSystem();m.update({immuneLoad:NaN,defenseReadiness:Infinity,circulationFlow:-3},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.filteringLoad,0);assert.equal(s.immuneReserve,.65);});
