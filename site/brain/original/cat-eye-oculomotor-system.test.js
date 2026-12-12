import test from "node:test";
import assert from "node:assert/strict";
import {CatEyeOculomotorSystem} from "./cat-eye-oculomotor-system.js";
test("pupil cue responds to light and stays bounded",()=>{const s=new CatEyeOculomotorSystem();const dark=s.update({ambientLight:0},.016);const bright=s.update({ambientLight:1},.016);assert.ok(dark.pupilDilation>=0&&dark.pupilDilation<=1);assert.ok(bright.pupilDilation<dark.pupilDilation);});
test("gaze follows normalized visual attention",()=>{const r=new CatEyeOculomotorSystem({smoothing:1}).update({attentionX:.8,attentionY:-.4},.016);assert.equal(r.gazeDirectionX,.8);assert.equal(r.gazeDirectionY,-.4);});
test("explicit blink closes eyelid cue",()=>{const r=new CatEyeOculomotorSystem().update({blink:true},.016);assert.ok(r.blinkClosure>0);assert.ok(r.eyelidOpenness<1);});
test("saccade and confidence remain bounded",()=>{const s=new CatEyeOculomotorSystem({smoothing:1});s.update({attentionX:-1,attentionY:-1},.016);const r=s.update({attentionX:1,attentionY:1,fixationConfidence:4},.016);assert.ok(r.saccadeMagnitude>=0&&r.saccadeMagnitude<=1);assert.equal(r.fixationConfidence,1);});
test("reset restores neutral state",()=>{const s=new CatEyeOculomotorSystem();s.update({attentionX:1,blink:true},.016);const r=s.reset();assert.equal(r.gazeDirectionX,0);assert.equal(r.gazeDirectionY,0);assert.equal(r.pupilDilation,.5);});