import test from 'node:test';
import assert from 'node:assert/strict';
import {CatSkinFurSystem} from './cat-skin-fur-system.js';
const keys=['skinContact','surfaceSensitivity','coatCoverage','follicleActivity','furLift','furMotion','skinHydration','thermalInsulation','regionalContact'];
test('all numeric outputs stay normalized',()=>{const s=new CatSkinFurSystem();const x=s.update({coatCoverage:9,skinHydration:-4,arousal:Infinity,coldLoad:NaN},.1);for(const k of keys)assert.ok(x[k]>=0&&x[k]<=1);});
test('contact metadata drives skin and follicle cues',()=>{const s=new CatSkinFurSystem();const x=s.update({contacts:[{region:'back',intensity:1,confidence:1}]},.1);assert.ok(x.skinContact>0);assert.ok(x.follicleActivity>0);assert.equal(x.dominantRegion,'back');});
test('arousal and cold load raise fur lift cue',()=>{const s=new CatSkinFurSystem();const low=s.update({arousal:0,coldLoad:0},.1);const high=s.update({arousal:1,coldLoad:1},.1);assert.ok(high.furLift>low.furLift);});
test('coat coverage contributes to insulation proxy',()=>{const s=new CatSkinFurSystem();const low=s.update({coatCoverage:0},.1);s.reset();const high=s.update({coatCoverage:1},.1);assert.ok(high.thermalInsulation>low.thermalInsulation);});
test('reset restores baseline',()=>{const s=new CatSkinFurSystem();s.update({contacts:[{region:'paws',intensity:1,confidence:1}],arousal:1},.1);const x=s.reset();assert.equal(x.skinContact,0);assert.equal(x.furLift,0);assert.equal(x.coatCoverage,.8);});
