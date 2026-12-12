import test from "node:test";
import assert from "node:assert/strict";
import {
  NeuralBodyBridge,
  BasicBodyAdapter,
  AdvancedBodyAdapter
} from "./neural-body-bridge.js";

test("mode switches preserve the same brain instance and sequence", () => {
  const bridge = new NeuralBodyBridge();
  const brain = bridge.brain;
  const first = bridge.step(0.016, { hunger: 20, energy: 80 }, { novelty: 0.4 });
  bridge.setMode("advanced");
  const second = bridge.step(0.016, { hunger: 20, energy: 80 }, { novelty: 0.4 });
  assert.equal(bridge.brain, brain);
  assert.equal(first.sequence, 1);
  assert.equal(second.sequence, 2);
  assert.equal(second.mode, "advanced");
});

test("basic adapter falls back when a clip is unavailable", () => {
  const adapter = new BasicBodyAdapter({ resolveClip: () => null, neutralClip: "neutral" });
  const result = adapter.apply({
    intent: "explore",
    locomotion: { gait: "walk", speed: 0.3, turn: 0, direction: { x: 0, z: 1 } }
  });
  assert.equal(result.clip, "neutral");
  assert.equal(result.fallback, true);
});

test("advanced adapter refuses an unverified rig", () => {
  assert.throws(
    () => new AdvancedBodyAdapter({ rigProfile: { verified: false }, driveRig() {} }),
    /verified/
  );
});

test("advanced adapter sends bounded semantic targets to a verified driver", () => {
  let received;
  const adapter = new AdvancedBodyAdapter({
    rigProfile: { verified: true, id: "test-rig-v1" },
    driveRig(targets) { received = targets; return true; }
  });
  const result = adapter.apply({
    posture: "neutral",
    locomotion: { gait: "run", speed: 4, turn: 9, direction: { x: 4, z: -4 } },
    balance: 1.2,
    urgency: -1,
    reflex: "none"
  });
  assert.equal(result.accepted, true);
  assert.equal(received.speed, 1);
  assert.ok(received.turn <= Math.PI);
  assert.equal(received.direction.x, 1);
  assert.equal(received.direction.z, -1);
  assert.equal(received.balance, 1);
  assert.equal(received.urgency, 0);
});
