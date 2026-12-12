import test from "node:test";
import assert from "node:assert/strict";
import {CatFluidBalanceSystem} from "./cat-fluid-balance-system.js";
const valid=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all fluid and renal cues remain normalized",()=>{const m=new CatFluidBalanceSystem();for(let i=0;i<120;i++)m.update({waterIntake:1,hydration:1,activity:1,heatLoad:1,fluidLossCue:1},.1);assert.equal(valid(m.snapshot()),true);});
test("water intake and hydration support fluid reserve",()=>{const m=new CatFluidBalanceSystem();for(let i=0;i<120;i++)m.update({waterIntake:1,hydration:1,activity:0,heatLoad:0,rest:1},.1);assert.ok(m.snapshot().fluidReserve>.7);});
test("fluid loss and heat raise thirst and conservation cues",()=>{const m=new CatFluidBalanceSystem();for(let i=0;i<120;i++)m.update({hydration:.1,activity:1,heatLoad:1,fluidLossCue:1},.1);assert.ok(m.snapshot().thirstDrive>.4);assert.ok(m.snapshot().conservationMode>.3);});
test("activity and fluid loss increase abstract renal workload",()=>{const m=new CatFluidBalanceSystem();for(let i=0;i<120;i++)m.update({hydration:.3,activity:1,heatLoad:.8,fluidLossCue:.8},.1);assert.ok(m.snapshot().renalWorkload>.3);});
test("invalid values stay bounded and reset restores baseline",()=>{const m=new CatFluidBalanceSystem();m.update({waterIntake:NaN,hydration:Infinity,heatLoad:-Infinity},NaN);assert.equal(valid(m.snapshot()),true);const s=m.reset();assert.equal(s.fluidBalance,.7);assert.equal(s.renalWorkload,.15);});
