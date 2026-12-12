import test from "node:test";
import assert from "node:assert/strict";
import {CatBoneMarrowSystem} from "./cat-bone-marrow-system.js";
const keys=["productionReadiness","redCellSupport","whiteCellSupport","plateletSupport","marrowWorkload","recoverySupport","productionBalance"];
test("all outputs remain normalized",()=>{const s=new CatBoneMarrowSystem();const x=s.update({energyReserve:9,hydration:-4,challengeCue:2,stress:3},.1);for(const k of keys)assert.ok(x[k]>=0&&x[k]<=1);});
test("challenge and immune demand increase white-cell support cue",()=>{const s=new CatBoneMarrowSystem();const a=s.update({challengeCue:0,immuneLoad:0,energyReserve:1,hydration:1,rest:1},.1);const b=s.update({challengeCue:1,immuneLoad:1,defenseReadiness:1,energyReserve:1,hydration:1,rest:1},.1);assert.ok(b.whiteCellSupport>a.whiteCellSupport);});
test("energy, hydration and rest support recovery",()=>{const s=new CatBoneMarrowSystem();const a=s.update({energyReserve:0,hydration:0,rest:0,immuneLoad:0},.1);const b=s.update({energyReserve:1,hydration:1,rest:1,immuneLoad:0},.1);assert.ok(b.recoverySupport>a.recoverySupport);});
test("stress and immune demand raise workload",()=>{const s=new CatBoneMarrowSystem();const a=s.update({},.1);const b=s.update({stress:1,immuneLoad:1,challengeCue:1},.1);assert.ok(b.marrowWorkload>a.marrowWorkload);});
test("invalid values are bounded and reset restores baseline",()=>{const s=new CatBoneMarrowSystem();s.update({energyReserve:NaN,hydration:Infinity},.1);for(const k of keys)assert.ok(s.snapshot()[k]>=0&&s.snapshot()[k]<=1);const r=s.reset();assert.equal(r.productionReadiness,.35);});
