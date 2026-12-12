import test from "node:test";
import assert from "node:assert/strict";
import {CatFacialExpressionSystem} from "./cat-facial-expression-system.js";
test("curiosity increases forward whisker and eye cues",()=>{const r=new CatFacialExpressionSystem({smoothing:1}).update({curiosity:1,attention:1},.016);assert.ok(r.whiskerForward>.7);assert.ok(r.eyelidOpenness>.7);});
test("fear raises tension and rearward whisker cue",()=>{const r=new CatFacialExpressionSystem({smoothing:1}).update({fear:1,stress:.8,earPin:1},.016);assert.ok(r.browTension>.5);assert.ok(r.whiskerBack>.7);});
test("comfort supports facial relaxation",()=>{const r=new CatFacialExpressionSystem({smoothing:1}).update({comfort:1,stress:0,fear:0},.016);assert.ok(r.facialRelaxation>.9);});
test("all outputs stay bounded",()=>{const r=new CatFacialExpressionSystem({smoothing:1}).update({fear:8,stress:8,curiosity:8,comfort:8,attention:8,blink:8,pupilDilation:8,earPin:8,whiskerActivity:8},.016);for(const k of ["eyelidOpenness","browTension","muzzleTension","whiskerForward","whiskerBack","mouthOpenness","pupilDilation","cheekLift","facialRelaxation"])assert.ok(r[k]>=0&&r[k]<=1);});
test("reset returns neutral values",()=>{const s=new CatFacialExpressionSystem();s.update({fear:1,stress:1},.016);const r=s.reset();assert.equal(r.browTension,0);assert.equal(r.whiskerBack,0);});