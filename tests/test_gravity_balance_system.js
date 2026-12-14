import test from "node:test";
import assert from "node:assert/strict";
import { GravityBalanceSystem } from "../site/brain/original/gravity-balance-system.js";

test("missing paw sensors do not create artificial contact loss", () => {
  const system = new GravityBalanceSystem({ responseRate: 20 });
  const result = system.update({ pawContactIntent: { sensorDataPresent: false, averageConfidence: 0, contactCount: 0 } }, 0.05);
  assert.equal(result.stability, 1);
  assert.equal(result.contactCount, null);
  assert.equal(result.slipRisk, 0);
});

test("uses coarse paw-count support only when sensor data exists", () => {
  const system = new GravityBalanceSystem({ responseRate: 20 });
  const result = system.update({ pawContactIntent: { sensorDataPresent: true, averageConfidence: 0.5, contactCount: 2, paws: {} } }, 0.05);
  assert.equal(result.contactCount, 2);
  assert.ok(Math.abs(result.supportMargin - (0.45 + 0.55 * Math.exp(-1))) < 1e-9);
  assert.ok(result.stability < 1);
});

test("slipping contacts increase the reported slip risk", () => {
  const system = new GravityBalanceSystem({ responseRate: 20 });
  const paws = {
    leftFront: { contact: true, slip: true },
    rightFront: { contact: true, slip: false },
    leftHind: { contact: false, slip: false },
    rightHind: { contact: false, slip: false }
  };
  const result = system.update({ pawContactIntent: { sensorDataPresent: true, averageConfidence: 0.5, contactCount: 2, paws } }, 0.05);
  assert.equal(result.slipCount, 1);
  assert.equal(result.slipRisk, 0.25);
});

test("explicit support margin overrides the coarse paw-count proxy", () => {
  const system = new GravityBalanceSystem({ responseRate: 20 });
  const result = system.update({ supportMargin: 0.9, pawContactIntent: { sensorDataPresent: true, averageConfidence: 1, contactCount: 1, paws: {} } }, 0.05);
  assert.ok(result.supportMargin < 1 && result.supportMargin > 0.9);
});

test("reset restores neutral diagnostics", () => {
  const system = new GravityBalanceSystem();
  system.update({ pawContactIntent: { sensorDataPresent: true, averageConfidence: 0, contactCount: 0, paws: {} } }, 0.05);
  const result = system.reset();
  assert.equal(result.contactCount, null);
  assert.equal(result.slipCount, 0);
  assert.equal(result.stability, 1);
});
