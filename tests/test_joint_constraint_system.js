import test from "node:test";
import assert from "node:assert/strict";
import { JointConstraintSystem } from "../site/brain/original/joint-constraint-system.js";

test("idle locomotion returns limb and spine intent toward neutral", () => {
  const system = new JointConstraintSystem({ maxRate: 10 });
  system.update({ locomotion: { gait: "walk", speed: 1, stride: 0.5, gaitPhase: 0.25 } }, 0.05);
  const result = system.update({ locomotion: { gait: "idle", speed: 0, stride: 0, gaitPhase: 0 } }, 0.05);
  assert.equal(result.spineFlex, 0);
  assert.equal(result.forelimbDrive, 0);
  assert.equal(result.hindlimbDrive, 0);
});

test("outputs remain within configured channel limits", () => {
  const system = new JointConstraintSystem({
    maxRate: 10,
    limits: {
      spineFlex: [-0.2, 0.2],
      forelimbDrive: [-0.3, 0.3],
      hindlimbDrive: [-0.4, 0.4]
    }
  });
  for (let i = 0; i < 20; i++) {
    const result = system.update({
      locomotion: { gait: "run", speed: 1, stride: 0.72, gaitPhase: i / 20 },
      balance: 1,
      urgency: 1
    }, 0.05);
    assert.ok(result.spineFlex >= -0.2 && result.spineFlex <= 0.2);
    assert.ok(result.forelimbDrive >= -0.3 && result.forelimbDrive <= 0.3);
    assert.ok(result.hindlimbDrive >= -0.4 && result.hindlimbDrive <= 0.4);
  }
});

test("large frame delta is capped and output changes are rate-limited", () => {
  const system = new JointConstraintSystem({ maxRate: 2 });
  const result = system.update({
    locomotion: { gait: "walk", speed: 1, stride: 0.72, gaitPhase: 0.25 }
  }, 10);
  assert.ok(Math.abs(result.forelimbDrive) <= 0.1 + 1e-9);
});

test("invalid numeric inputs produce finite bounded outputs", () => {
  const system = new JointConstraintSystem();
  const result = system.update({
    urgency: Number.NaN,
    balance: Number.POSITIVE_INFINITY,
    locomotion: {
      gait: "walk",
      speed: Number.NaN,
      stride: Number.POSITIVE_INFINITY,
      gaitPhase: Number.NaN,
      turn: Number.NaN
    }
  }, Number.NaN);
  for (const value of Object.values(result)) {
    assert.ok(Number.isFinite(value));
    assert.ok(value >= -1 && value <= 1);
  }
});

test("neutral resets all semantic channels immediately", () => {
  const system = new JointConstraintSystem({ maxRate: 10 });
  system.update({ locomotion: { gait: "walk", speed: 1, stride: 0.72, gaitPhase: 0.25 } }, 0.05);
  const result = system.neutral();
  assert.deepEqual({ ...result }, {
    spineFlex: 0,
    forelimbDrive: 0,
    hindlimbDrive: 0,
    headPitch: 0,
    tailCounterbalance: 0
  });
});

test("balance corrections add bounded posture biases to semantic joints", () => {
  const system = new JointConstraintSystem({ maxRate: 10 });
  const result = system.update({
    locomotion: { gait: "idle", speed: 0, stride: 0, gaitPhase: 0 },
    balance: 1,
    balanceCorrectionX: 1,
    balanceCorrectionZ: -1
  }, 0.05);
  assert.ok(result.spineFlex < 0);
  assert.ok(result.forelimbDrive < 0);
  assert.ok(result.hindlimbDrive > 0);
  assert.ok(result.headPitch < 0);
  assert.ok(result.tailCounterbalance > 0);
});

test("invalid balance corrections are safely neutralized", () => {
  const system = new JointConstraintSystem({ maxRate: 10 });
  const result = system.update({
    locomotion: { gait: "idle", speed: 0 },
    balanceCorrectionX: Number.NaN,
    balanceCorrectionZ: Number.POSITIVE_INFINITY
  }, 0.05);
  assert.equal(result.spineFlex, 0);
  assert.equal(result.tailCounterbalance, 0);
});
