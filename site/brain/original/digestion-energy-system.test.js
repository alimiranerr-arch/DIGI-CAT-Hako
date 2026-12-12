import test from "node:test";
import assert from "node:assert/strict";
import { DigestionEnergySystem } from "./digestion-energy-system.js";

test("all nutrition outputs remain finite and normalized",()=>{
  const system=new DigestionEnergySystem();
  const s=system.update({foodIntake:1,waterIntake:1,activity:1},0.25);
  for(const key of ["stomachFill","digestionProgress","energyReserve","hydration","appetite"]) {
    assert.ok(Number.isFinite(s[key])&&s[key]>=0&&s[key]<=1,key);
  }
});

test("food intake increases stomach fill",()=>{
  const system=new DigestionEnergySystem();
  const s=system.update({foodIntake:1},0.25);
  assert.ok(s.stomachFill>0);
  assert.ok(["digesting","full"].includes(s.phase));
});

test("water intake supports hydration without exceeding bounds",()=>{
  const system=new DigestionEnergySystem();
  const before=system.snapshot().hydration;
  const after=system.update({waterIntake:1},0.25).hydration;
  assert.ok(after>=before);
  assert.ok(after<=1);
});

test("activity consumes more energy than rest",()=>{
  const resting=new DigestionEnergySystem();
  const active=new DigestionEnergySystem();
  const a=resting.update({resting:true},0.25).energyReserve;
  const b=active.update({activity:1},0.25).energyReserve;
  assert.ok(a>b);
});

test("large and invalid time steps are safely bounded",()=>{
  const system=new DigestionEnergySystem();
  const a=system.update({foodIntake:Infinity},100);
  assert.equal(a.stomachFill,0);
  assert.ok(a.energyReserve>=0&&a.energyReserve<=1);
});

test("reset returns to a stable baseline",()=>{
  const system=new DigestionEnergySystem();
  system.update({foodIntake:1,waterIntake:1},0.25);
  const s=system.reset();
  assert.equal(s.stomachFill,0);
  assert.equal(s.energyReserve,0.75);
  assert.equal(s.hydration,1);
  assert.equal(s.phase,"fasted");
});
