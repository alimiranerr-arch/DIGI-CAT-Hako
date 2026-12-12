import test from 'node:test';
import assert from 'node:assert/strict';
import {CatMuscleFiberSystem} from './cat-muscle-fiber-system.js';
const keys=['slowFiberRecruitment','fastFiberRecruitment','activationLoad','fatigue','recovery','availableCapacity','coordination'];
test('all outputs remain normalized',()=>{const s=new CatMuscleFiberSystem();const x=s.update({activity:9,energyReserve:-2,urgency:4,perfusion:Infinity},.1);for(const k of keys)assert.ok(x[k]>=0&&x[k]<=1);});
test('higher activation and activity increase fatigue',()=>{const s=new CatMuscleFiberSystem();const a=s.update({activity:0,muscleIntent:{a:0,b:0},energyReserve:1,perfusion:1},.1);const b=s.update({activity:1,muscleIntent:{a:1,b:1},energyReserve:1,perfusion:1},.1);assert.ok(b.fatigue>a.fatigue);});
test('rest, energy and perfusion improve recovery cue',()=>{const s=new CatMuscleFiberSystem();const a=s.update({rest:0,energyReserve:0,perfusion:0,activity:1},.1);const b=s.update({rest:1,energyReserve:1,perfusion:1,activity:0},.1);assert.ok(b.recovery>a.recovery);});
test('fast recruitment rises with demanding activation',()=>{const s=new CatMuscleFiberSystem();const a=s.update({activity:.1,muscleIntent:{a:.1,b:.1}},.1);const b=s.update({activity:1,muscleIntent:{a:1,b:1},urgency:1},.1);assert.ok(b.fastFiberRecruitment>a.fastFiberRecruitment);});
test('invalid inputs are bounded and reset restores baseline',()=>{const s=new CatMuscleFiberSystem();s.update({activity:NaN,energyReserve:Infinity},.1);for(const k of keys)assert.ok(s.snapshot()[k]>=0&&s.snapshot()[k]<=1);assert.equal(s.reset().availableCapacity,1);});
