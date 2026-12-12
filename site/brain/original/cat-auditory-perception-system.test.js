import test from "node:test";
import assert from "node:assert/strict";
import { CatAuditoryPerceptionSystem } from "./cat-auditory-perception-system.js";

test("normalizes events and caps input count",()=>{
  const system=new CatAuditoryPerceptionSystem();
  const state=system.update(Array.from({length:40},(_,i)=>({id:i,type:"music",confidence:1,intensity:.5,distance:.2})),.1);
  assert.equal(state.eventCount,24);
  assert.ok(state.events.every(event=>event.intensity>=0&&event.intensity<=1));
});

test("strong nearby sound creates orienting cue",()=>{
  const system=new CatAuditoryPerceptionSystem();
  const state=system.update([{type:"door_sound",confidence:1,intensity:1,distance:.1,directionX:-.7}],.1);
  assert.ok(state.orientingCue>0);
  assert.equal(state.directionX,-.7);
});

test("cat vocalization and human voice remain separate signals",()=>{
  const system=new CatAuditoryPerceptionSystem();
  const state=system.update([{type:"cat_vocalization",confidence:.9,intensity:.8},{type:"human_voice",confidence:.8,intensity:.7}],.1);
  assert.ok(state.vocalCue>0);
  assert.ok(state.humanVoiceCue>0);
});

test("invalid numeric values are bounded and unknown labels are safe",()=>{
  const system=new CatAuditoryPerceptionSystem();
  const state=system.update([{type:"private_audio_label",confidence:Infinity,intensity:NaN,distance:Infinity,directionX:Infinity}],.1);
  assert.equal(state.nearestType,"unknown");
  assert.ok(state.events.every(event=>[event.confidence,event.intensity,event.distance,event.directionX].every(Number.isFinite)));
});

test("reset clears audio event state",()=>{
  const system=new CatAuditoryPerceptionSystem();
  system.update([{type:"traffic",confidence:1,intensity:1}],.1);
  const state=system.reset();
  assert.equal(state.eventCount,0);
  assert.equal(state.auditoryActivity,0);
});
