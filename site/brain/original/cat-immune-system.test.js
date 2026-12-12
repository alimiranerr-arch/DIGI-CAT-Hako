import test from "node:test";
import assert from "node:assert/strict";
import {CatImmuneSystem} from "./cat-immune-system.js";
const bounded=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all outputs stay normalized",()=>{const m=new CatImmuneSystem();for(let i=0;i<100;i++)m.update({challengeLevel:1,irritationCue:.8,tissueStress:.7,stress:.6,rest:.4,energyReserve:.5,hydration:.3},1/30);assert.equal(bounded(m.snapshot()),true);});
test("environmental challenge raises abstract immune load",()=>{const m=new CatImmuneSystem();for(let i=0;i<80;i++)m.update({challengeLevel:.9},.1);assert.ok(m.snapshot().immuneLoad>.4);assert.ok(m.snapshot().defenseReadiness>.25);});
test("rest and resources support recovery",()=>{const m=new CatImmuneSystem();for(let i=0;i<80;i++)m.update({challengeLevel:.2,rest:1,energyReserve:1,hydration:1},.1);assert.ok(m.snapshot().recoverySignal>.3);assert.ok(m.snapshot().barrierSupport>.6);});
test("high challenge contributes bounded energy cost",()=>{const m=new CatImmuneSystem();for(let i=0;i<100;i++)m.update({challengeLevel:1,irritationCue:1,tissueStress:1},.1);assert.ok(m.snapshot().energyCost>0);assert.equal(bounded(m.snapshot()),true);});
test("invalid inputs remain safe and reset restores baseline",()=>{const m=new CatImmuneSystem();m.update({challengeLevel:NaN,hydration:Infinity},NaN);assert.equal(bounded(m.snapshot()),true);const s=m.reset();assert.equal(s.immuneLoad,0);assert.equal(s.defenseReadiness,.25);});
