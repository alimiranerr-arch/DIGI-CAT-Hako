import test from "node:test";
import assert from "node:assert/strict";
import { CirculationSystem } from "./circulation-system.js";

test("all circulation outputs stay finite and normalized",()=>{
  const s=new CirculationSystem().update({activity:.8,arousal:.3,stress:.2,respiratoryCue:.7,energyReserve:.8,hydration:.9,stability:.8},.05);
  for(const key of ["pulseRate","pulsePhase","pumpStrength","flow","vascularResistance","oxygenDelivery","perfusion","activityDemand"]) assert.ok(Number.isFinite(s[key])&&s[key]>=0&&s[key]<=1,key);
});

test("activity raises pulse-rate target over time",()=>{
  const system=new CirculationSystem();
  const rest=system.update({activity:0},.05).pulseRate;
  let active=rest;
  for(let i=0;i<40;i++) active=system.update({activity:1},.05).pulseRate;
  assert.ok(active>rest);
});

test("reduced respiratory cue limits abstract oxygen delivery",()=>{
  const high=new CirculationSystem();
  const low=new CirculationSystem();
  let a,b;
  for(let i=0;i<20;i++){
    a=high.update({respiratoryCue:1},.05);
    b=low.update({respiratoryCue:0},.05);
  }
  assert.ok(a.oxygenDelivery>b.oxygenDelivery);
});

test("invalid inputs and oversized time steps remain bounded",()=>{
  const s=new CirculationSystem().update({activity:Infinity,hydration:NaN,stress:9},100);
  assert.ok(s.pulseRate>=0&&s.pulseRate<=1);
  assert.ok(s.flow>=0&&s.flow<=1);
  assert.ok(s.oxygenDelivery>=0&&s.oxygenDelivery<=1);
});

test("pulse phase wraps and beat events are boolean",()=>{
  const system=new CirculationSystem();
  let sawBeat=false;
  for(let i=0;i<100;i++) {
    const s=system.update({activity:.6},.05);
    assert.ok(s.pulsePhase>=0&&s.pulsePhase<1);
    assert.equal(typeof s.beat,"boolean");
    sawBeat ||= s.beat;
  }
  assert.ok(sawBeat);
});

test("reset returns stable baseline",()=>{
  const system=new CirculationSystem();
  system.update({activity:1,stress:1},.05);
  const s=system.reset();
  assert.equal(s.activityDemand,0);
  assert.equal(s.pulsePhase,0);
  assert.equal(s.rhythm,"steady");
});
