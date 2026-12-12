import test from "node:test";
import assert from "node:assert/strict";
import {CatMultisensoryAttentionSystem} from "./cat-multisensory-attention-system.js";

test("selects the strongest reliable sensory channel",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:{visualActivity:.9,nearestConfidence:.95},auditory:{auditoryActivity:.2,confidence:.8}},.1);assert.equal(r.dominant,"visual");assert.ok(r.confidence>.9);});
test("fuses visual and auditory direction into a bounded attention point",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:{visualActivity:1,nearestConfidence:1,attentionX:.8,attentionY:.4},auditory:{auditoryActivity:1,confidence:1,orientingCue:1,directionX:-1,directionY:1}},.1);assert.ok(r.attentionX>=0&&r.attentionX<=1);assert.ok(r.attentionY>=0&&r.attentionY<=1);assert.ok(r.spatialConfidence>0);});
test("reports obstacle and contact urgency",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:{obstacleCue:.8},touch:{protectiveAttention:.6,contactConfidence:1}},.1);assert.ok(r.urgency>0);});
test("ignores empty and invalid signals",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:{visualActivity:NaN,nearestConfidence:Infinity}},.1);assert.equal(r.dominant,"none");assert.equal(r.activeChannels,0);});
test("keeps channel signals bounded and resets cleanly",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:8,auditory:-2,olfactory:.5,touch:.4,balance:.3},.1);for(const v of Object.values(r.channels))assert.ok(v>=0&&v<=1);assert.equal(s.reset().dominant,"none");});
test("tracks multisensory agreement and active channel count",()=>{const s=new CatMultisensoryAttentionSystem();const r=s.update({visual:{visualActivity:.7,nearestConfidence:.9},auditory:{auditoryActivity:.65,confidence:.9},olfactory:{olfactoryActivity:.6,confidence:.9}},.1);assert.equal(r.activeChannels,3);assert.ok(r.agreement>0);});
