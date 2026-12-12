import test from "node:test";
import assert from "node:assert/strict";
import {CatObjectTrackingSystem} from "./brain/original/cat-object-tracking-system.js";
test("creates a track from a structured detection",()=>{const s=new CatObjectTrackingSystem();const r=s.update([{id:"toy-1",type:"toy",confidence:.9,x:.2,y:.3,width:.2,height:.2,distance:.4}],.1);assert.equal(r.targetId,"toy-1");assert.equal(r.visible,true);assert.equal(r.trackCount,1);});
test("retains a briefly missing object with decaying confidence",()=>{const s=new CatObjectTrackingSystem();s.update([{id:"ball",confidence:1,x:.3,y:.4}],.1);const r=s.update([],.2);assert.equal(r.visible,false);assert.equal(r.targetId,"ball");assert.ok(r.confidence>0&&r.confidence<1);});
test("estimates short-horizon target position",()=>{const s=new CatObjectTrackingSystem();s.update([{id:"moving",confidence:1,x:.2,y:.2,velocityX:.4,velocityY:.1}],.1);const r=s.update([],.1);assert.ok(r.predictedX>=0&&r.predictedX<=1);assert.ok(r.predictedY>=0&&r.predictedY<=1);});
test("expires stale tracks after the bounded memory window",()=>{const s=new CatObjectTrackingSystem();s.update([{id:"gone",confidence:1}],.1);let r;for(let i=0;i<20;i++)r=s.update([],.25);assert.equal(r.trackCount,0);});
test("selects the strongest nearby target",()=>{const s=new CatObjectTrackingSystem();const r=s.update([{id:"far",confidence:1,distance:.9},{id:"near",confidence:.8,distance:.1}],.1);assert.equal(r.targetId,"near");});
test("bounds coordinates and supports reset",()=>{const s=new CatObjectTrackingSystem();s.update([{id:"edge",confidence:2,x:4,y:-2,velocityX:9}],.1);const r=s.snapshot();assert.ok(r.x>=0&&r.x<=1);assert.ok(r.velocityX<=2);assert.equal(s.reset().trackCount,0);});
