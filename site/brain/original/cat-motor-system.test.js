import test from "node:test";
import assert from "node:assert/strict";
import { CatMotorSystem } from "./cat-motor-system.js";

test("motor output includes bounded gait timing and semantic support state", () => {
  const motor = new CatMotorSystem();
  const state = motor.update("play", { energy: 1, balance: 1, targetX: 0.2, targetZ: 0.9 }, 0.1);
  assert.ok(state.cadence >= 0 && state.cadence <= 1);
  assert.ok(state.stride >= 0 && state.stride <= 0.72);
  assert.ok(state.gaitPhase >= 0 && state.gaitPhase < 1);
  assert.ok(["stable", "cautious", "recovering"].includes(state.support));
  assert.ok(Number.isFinite(state.acceleration));
});

test("low balance or excessive tilt selects a bounded recovery response", () => {
  const motor = new CatMotorSystem();
  const state = motor.update("explore", {
    energy: 1, balance: 0.1, bodyTilt: 0.9, angularMotion: 0.9
  }, 0.1);
  assert.equal(state.reflex, "recover-balance");
  assert.equal(state.support, "recovering");
  assert.ok(state.speed <= 0.12);
  assert.ok(state.recovery >= 0 && state.recovery <= 1);
});

test("obstacles reduce speed and request avoidance", () => {
  const motor = new CatMotorSystem();
  const state = motor.update("play", { energy: 1, obstacle: 1 }, 0.1);
  assert.equal(state.reflex, "avoid-obstacle");
  assert.ok(state.speed <= 0.12);
});

test("idle motion does not advance gait cadence", () => {
  const motor = new CatMotorSystem();
  const state = motor.update("rest", { energy: 1, balance: 1 }, 0.1);
  assert.equal(state.cadence, 0);
  assert.equal(state.gait, "idle");
});
