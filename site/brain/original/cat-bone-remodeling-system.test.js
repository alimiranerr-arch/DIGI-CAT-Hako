import test from "node:test";
import assert from "node:assert/strict";
import {CatBoneRemodelingSystem} from "./cat-bone-remodeling-system.js";
const keys=["formationCue","resorptionCue","remodelingBalance","densityProxy","growthSupport","strainLoad","recoverySupport"];
test("outputs remain normalized",()=>{const s=new CatBoneRemodelingSystem();const x=s.update({activity:4,mineralNutrition:-2,growthStage:9,stress:3},.1);for(const k of keys)assert.ok(x[k]>=0&&x[k]<=1);});
test("nutrition, activity and growth support formation cues",()=>{const s=new CatBoneRemodelingSystem();const a=s.update({activity:0,mineralNutrition:0,growthStage:0,energyReserve:0,growthSignal:0,recovery:0},.1);const b=s.update({activity:1,mineralNutrition:1,growthStage:1,energyReserve:1,growthSignal:1,recovery:1},.1);assert.ok(b.formationCue>a.formationCue);});
test("stress and low recovery increase resorption cues",()=>{const s=new CatBoneRemodelingSystem();const a=s.update({stress:0,recovery:1,mineralNutrition:1,mechanicalStrain:0},.1);const b=s.update({stress:1,recovery:0,mineralNutrition:0,mechanicalStrain:1},.1);assert.ok(b.resorptionCue>a.resorptionCue);});
test("growth support follows growth and resource signals",()=>{const s=new CatBoneRemodelingSystem();const a=s.update({growthStage:0,mineralNutrition:0,energyReserve:0,growthSignal:0},.1);const b=s.update({growthStage:1,mineralNutrition:1,energyReserve:1,growthSignal:1},.1);assert.ok(b.growthSupport>a.growthSupport);});
test("invalid inputs remain bounded and reset restores baseline",()=>{const s=new CatBoneRemodelingSystem();s.update({activity:NaN,mineralNutrition:Infinity},.1);for(const k of keys)assert.ok(s.snapshot()[k]>=0&&s.snapshot()[k]<=1);assert.equal(s.reset().densityProxy,.5);});
