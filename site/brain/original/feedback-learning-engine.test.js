import test from "node:test";
import assert from "node:assert/strict";
import { FeedbackLearningEngine } from "./feedback-learning-engine.js";

const command = (sequence, intent = "play") => ({ sequence, intent });

test("valid feedback is correlated and trains only the matching action", () => {
  const calls = [];
  const engine = new FeedbackLearningEngine({ brain: { learn: (...args) => calls.push(args) } });
  assert.equal(engine.registerCommand(command(1, "explore")), true);
  const result = engine.submitFeedback({ commandSequence: 1, completed: true, stability: 1 });
  assert.equal(result.accepted, true);
  assert.equal(result.action, "explore");
  assert.equal(result.reward, 0.65);
  assert.deepEqual(calls, [["explore", 0.65]]);
});

test("invalid, non-finite, and out-of-range feedback is rejected without learning", () => {
  const calls = [];
  const engine = new FeedbackLearningEngine({ brain: { learn: (...args) => calls.push(args) } });
  engine.registerCommand(command(1));
  assert.equal(engine.submitFeedback({ commandSequence: 1, stability: NaN }).accepted, false);
  assert.equal(engine.submitFeedback({ commandSequence: 1, stability: 1.1 }).accepted, false);
  assert.equal(calls.length, 0);
  assert.equal(engine.snapshot().pendingSequences.includes(1), true);
});

test("stale and duplicate feedback cannot train twice", () => {
  let count = 0;
  const engine = new FeedbackLearningEngine({ brain: { learn() { count++; } } });
  engine.registerCommand(command(2));
  assert.equal(engine.submitFeedback({ commandSequence: 1 }).reason, "stale-or-unknown");
  assert.equal(engine.submitFeedback({ commandSequence: 2, completed: true }).accepted, true);
  assert.equal(engine.submitFeedback({ commandSequence: 2, completed: true }).reason, "duplicate");
  assert.equal(count, 1);
  assert.equal(engine.snapshot().metrics.duplicates, 1);
});

test("contradictory outcomes are rejected and reward stays bounded", () => {
  const rewards = [];
  const engine = new FeedbackLearningEngine({ brain: { learn(action, reward) { rewards.push(reward); } } });
  engine.registerCommand(command(1));
  assert.equal(engine.submitFeedback({ commandSequence: 1, completed: true, interrupted: true }).accepted, false);
  engine.registerCommand(command(2));
  assert.equal(engine.submitFeedback({
    commandSequence: 2, rejected: true, obstacle: true, capabilityFailure: true, stability: 0
  }).reward, -1);
  assert.deepEqual(rewards, [-1]);
});

test("unknown commands and invalid command registrations are rejected", () => {
  const engine = new FeedbackLearningEngine({ brain: { learn() {} } });
  assert.equal(engine.registerCommand(command(0)), false);
  assert.equal(engine.registerCommand(command(1, "fly")), false);
  assert.equal(engine.submitFeedback({ commandSequence: 9 }).accepted, false);
});
