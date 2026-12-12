import test from "node:test";
import assert from "node:assert/strict";
import {CatLifeExperienceSystems} from "./cat-life-experience-systems.js";

test("adds scent category coverage to long-term experience",()=>{
 const life=new CatLifeExperienceSystems();
 const state=life.update({scentCategoryCount:4,scentFamiliarity:.8,scentReward:1},1);
 assert.equal(state.scentExperience,.5);
 assert.equal(state.scentFamiliarity,.8);
 assert.equal(state.scentRewardAssociation,1);
});

test("keeps scent experience metrics bounded",()=>{
 const life=new CatLifeExperienceSystems();
 const state=life.update({scentCategoryCount:100,scentFamiliarity:4,scentReward:-1},1);
 assert.equal(state.scentExperience,1);
 assert.equal(state.scentFamiliarity,1);
 assert.equal(state.scentRewardAssociation,0);
});

test("includes scent learning in the experience snapshot",()=>{
 const life=new CatLifeExperienceSystems();
 const state=life.update({scentCategoryCount:2,scentFamiliarity:.6,scentReward:.5},1);
 assert.ok(Object.hasOwn(state,"scentExperience"));
 assert.ok(Object.hasOwn(state,"scentFamiliarity"));
 assert.ok(Object.hasOwn(state,"scentRewardAssociation"));
});
