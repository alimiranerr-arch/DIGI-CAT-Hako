import test from "node:test";
import assert from "node:assert/strict";
import { QuadrupedGaitCoordinator } from "../site/brain/original/quadruped-gait-coordinator.js";

test("returns an independent phase record for all four limbs", () => {
  const coordinator = new QuadrupedGaitCoordinator();
  const result = coordinator.update({ gait: "walk", gaitPhase: 0.1, speed: 0.8 });
  assert.deepEqual(Object.keys(result.limbs), [
    "leftFront", "rightFront", "leftHind", "rightHind"
  ]);
  assert.equal(result.active, true);
  for (const limb of Object.values(result.limbs)) {
    assert.ok(limb.phase >= 0 && limb.phase < 1);
    assert.ok(limb.stance + limb.swing === 1);
  }
});

test("configured offsets are applied independently", () => {
  const coordinator = new QuadrupedGaitCoordinator({
    phaseOffsets: { custom: [0, 0.25, 0.5, 0.75] },
    dutyFactors: { custom: 0.5 }
  });
  const result = coordinator.update({ gait: "custom", gaitPhase: 0.1, speed: 1 });
  assert.deepEqual(Object.values(result.limbs).map(limb => limb.phase), [
    0.1, 0.35, 0.6, 0.85
  ]);
  assert.deepEqual(Object.values(result.limbs).map(limb => limb.stance), [
    1, 1, 0, 0
  ]);
});

test("idle or zero speed disables stance and swing signals", () => {
  const coordinator = new QuadrupedGaitCoordinator();
  for (const input of [
    { gait: "idle", gaitPhase: 0.4, speed: 1 },
    { gait: "walk", gaitPhase: 0.4, speed: 0 }
  ]) {
    const result = coordinator.update(input);
    assert.equal(result.active, false);
    for (const limb of Object.values(result.limbs)) {
      assert.equal(limb.stance, 0);
      assert.equal(limb.swing, 0);
    }
  }
});

test("unknown gait safely resolves to idle", () => {
  const result = new QuadrupedGaitCoordinator().update({
    gait: "unknown",
    gaitPhase: 0.2,
    speed: 1
  });
  assert.equal(result.gait, "idle");
  assert.equal(result.active, false);
});

test("rejects invalid limb layouts and phase offset arrays", () => {
  assert.throws(() => new QuadrupedGaitCoordinator({
    limbOrder: ["leftFront", "rightFront"]
  }), TypeError);
  assert.throws(() => new QuadrupedGaitCoordinator({
    phaseOffsets: { walk: [0, 0.5] }
  }), TypeError);
});

test("non-finite inputs are contained", () => {
  const result = new QuadrupedGaitCoordinator().update({
    gait: "walk",
    gaitPhase: Number.NaN,
    speed: Number.POSITIVE_INFINITY
  });
  assert.equal(result.active, false);
  for (const limb of Object.values(result.limbs)) {
    assert.ok(Number.isFinite(limb.phase));
  }
});
