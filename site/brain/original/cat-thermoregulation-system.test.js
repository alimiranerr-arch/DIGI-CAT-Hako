import test from "node:test";
import assert from "node:assert/strict";
import {CatThermoregulationSystem} from "./cat-thermoregulation-system.js";
const valid=s=>Object.values(s).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
test("all thermal cues remain normalized",()=>{const m=new CatThermoregulationSystem();for(let i=0;i<100;i++)m.update({ambientTemperature:1,bodyTemperature:1,activity:1,humidity:1,hydration:0},.1);assert.equal(valid(m.snapshot()),true);});
test("hotter ambient conditions raise heat and cooling cues",()=>{const m=new CatThermoregulationSystem();for(let i=0;i<100;i++)m.update({ambientTemperature:1,bodyTemperature:.8,activity:.7},.1);assert.ok(m.snapshot().heatLoad>.3);assert.ok(m.snapshot().coolingDrive>.2);});
test("cold ambient conditions raise cold and warming cues",()=>{const m=new CatThermoregulationSystem();for(let i=0;i<100;i++)m.update({ambientTemperature:0,bodyTemperature:.2,coatInsulation:.2},.1);assert.ok(m.snapshot().coldLoad>.3);assert.ok(m.snapshot().warmingDrive>.2);});
test("comfortable conditions retain higher comfort",()=>{const m=new CatThermoregulationSystem();for(let i=0;i<100;i++)m.update({ambientTemperature:.5,bodyTemperature:.5,activity:.1,humidity:.4,airflow:.5},.1);assert.ok(m.snapshot().thermalComfort>.7);});
test("invalid values are bounded and reset returns baseline",()=>{const m=new CatThermoregulationSystem();m.update({ambientTemperature:NaN,bodyTemperature:Infinity},NaN);assert.equal(valid(m.snapshot()),true);const s=m.reset();assert.equal(s.heatLoad,0);assert.equal(s.thermalComfort,.8);});
