import test from "node:test";
import assert from "node:assert/strict";
import { mergeSceneSensoryInputs } from "./scene-sensory-inputs.js";
import { CognitiveCatBrain } from "../brain/advanced/cognitive-brain.js";

test("scene sensory merge keeps other channels and adds visual/smell proxies", () => {
  const merged = mergeSceneSensoryInputs(
    { attention: { toy: 0.8, food: 0.25, owner: 0.4 }, foodScent: 0.65 },
    { sound: 0.4, touch: 0.3, threat: 0.1 }
  );
  assert.deepEqual(merged, {
    sound: 0.4, touch: 0.3, threat: 0.1, visual: 0.8, smell: 0.65
  });
});

test("merged scene inputs reach the matching cognitive model regions", () => {
  const brain = new CognitiveCatBrain();
  const near = {
    food: 0.5, toy: 0.2, rest: 0.1, novelty: 0.16,
    attention: { toy: 0.8, food: 0.25, owner: 0.4 },
    foodScent: 0.65
  };
  const stimuli = mergeSceneSensoryInputs(near, { sound: 0.4, touch: 0.3 });
  brain.step(0.01, { hunger: 40, energy: 70, curiosity: 60, stress: 10 }, near, stimuli);
  assert.ok(brain.regions.visual_cortex >= 0.8);
  assert.ok(brain.regions.olfactory_bulb >= 0.65);
  assert.ok(brain.regions.auditory_cortex >= 0.4);
  assert.ok(brain.regions.somatosensory_cortex >= 0.3);
});

test("malformed scene containers do not discard existing stimulus channels", () => {
  assert.deepEqual(
    mergeSceneSensoryInputs(null, { sound: 0.5, visual: 0.2, smell: 0.1 }),
    { sound: 0.5, visual: 0.2, smell: 0.1 }
  );
});

test("direct sensory stimulation decays by the model's configured factor", () => {
  const brain = new CognitiveCatBrain();
  const state = { hunger: 0, energy: 100, curiosity: 0, stress: 0 };
  const near = { food: 0, toy: 0, rest: 0, novelty: 0 };
  brain.stimulate("visual", 0.8);
  brain.stimulate("smell", 0.8);
  brain.step(0.01, state, near, {});
  assert.ok(Math.abs(brain.sensoryInputs.visual - 0.576) < 1e-12);
  assert.ok(Math.abs(brain.sensoryInputs.smell - 0.576) < 1e-12);
  brain.step(0.01, state, near, {});
  assert.ok(Math.abs(brain.sensoryInputs.visual - 0.41472) < 1e-12);
  assert.ok(Math.abs(brain.sensoryInputs.smell - 0.41472) < 1e-12);
});

test("repeated sensory stimulation replenishes the decaying input", () => {
  const brain = new CognitiveCatBrain();
  const state = { hunger: 0, energy: 100, curiosity: 0, stress: 0 };
  const near = { food: 0, toy: 0, rest: 0, novelty: 0 };
  brain.stimulate("sound", 0.5);
  brain.step(0.01, state, near, {});
  const decayed = brain.sensoryInputs.sound;
  brain.stimulate("sound", 0.3);
  assert.ok(brain.sensoryInputs.sound > decayed);
  brain.step(0.01, state, near, {});
  assert.ok(brain.sensoryInputs.sound > decayed * 0.72);
  assert.ok(brain.regions.auditory_cortex >= decayed * 0.72);
});

test("invalid or out-of-range direct stimulus cannot corrupt sensory state", () => {
  const brain = new CognitiveCatBrain();
  brain.stimulate("visual", Number.NaN);
  brain.stimulate("smell", Number.POSITIVE_INFINITY);
  brain.stimulate("sound", 4);
  brain.stimulate("touch", -2);
  assert.deepEqual(brain.sensoryInputs, {
    visual: 0, sound: 1, touch: 0, smell: 0
  });
  assert.ok(Object.values(brain.regions).every(Number.isFinite));
  assert.ok(Object.values(brain.regions).every(value => value >= 0 && value <= 1));
});

test("transient scene inputs do not persist after the scene stimulus is removed", () => {
  const brain = new CognitiveCatBrain();
  const state = { hunger: 0, energy: 100, curiosity: 0, stress: 0 };
  const activeScene = { food: 0, toy: 0, rest: 0, novelty: 0 };
  const emptyScene = { food: 0, toy: 0, rest: 0, novelty: 0 };
  brain.step(0.01, state, activeScene, { visual: 0.9, smell: 0.7 });
  assert.equal(brain.regions.visual_cortex, 0.9);
  assert.equal(brain.regions.olfactory_bulb, 0.7);
  brain.step(0.01, state, emptyScene, {});
  // Residual activity may arrive through modeled inter-region links; it must
  // fall below the removed direct stimulus rather than vanish instantly.
  assert.ok(brain.regions.visual_cortex < 0.9);
  assert.ok(brain.regions.olfactory_bulb < 0.7);
});

test("auditory and somatosensory region activity follows the configured 0.78 decay", () => {
  const brain = new CognitiveCatBrain();
  const state = { hunger: 0, energy: 100, curiosity: 0, stress: 0 };
  const near = { food: 0, toy: 0, rest: 0, novelty: 0 };
  brain.step(0.01, state, near, { sound: 0.8, touch: 0.6 });
  assert.equal(brain.regions.auditory_cortex, 0.8);
  assert.equal(brain.regions.somatosensory_cortex, 0.6);
  brain.step(0.01, state, near, {});
  // The 0.78 local decay is a lower bound because network links can add input.
  assert.ok(brain.regions.auditory_cortex >= 0.624);
  assert.ok(brain.regions.auditory_cortex <= 0.8);
  assert.ok(brain.regions.somatosensory_cortex >= 0.468);
  assert.ok(brain.regions.somatosensory_cortex <= 0.6);
});

test("repeated scene inputs sustain region activity without accumulating above one", () => {
  const brain = new CognitiveCatBrain();
  const state = { hunger: 0, energy: 100, curiosity: 0, stress: 0 };
  const near = { food: 0, toy: 0, rest: 0, novelty: 0 };
  for (let i = 0; i < 20; i++) {
    brain.step(0.01, state, near, { sound: 0.9, touch: 0.75 });
  }
  assert.ok(brain.regions.auditory_cortex >= 0.9);
  assert.ok(brain.regions.auditory_cortex <= 1);
  assert.ok(brain.regions.somatosensory_cortex >= 0.75);
  assert.ok(brain.regions.somatosensory_cortex <= 1);
  assert.ok(Object.values(brain.regions).every(value => value >= 0 && value <= 1));
});


test("100-step mixed sensory and learning stress test stays finite and bounded", () => {
  const brain = new CognitiveCatBrain();
  const actions = new Set(["eat", "play", "rest", "explore"]);
  for (let i = 0; i < 100; i++) {
    const phase = i % 4;
    const near = {
      food: phase === 0 ? 0.85 : 0.12,
      toy: phase === 1 ? 0.9 : 0.08,
      rest: phase === 2 ? 0.8 : 0.1,
      novelty: phase === 3 ? 0.95 : 0.15,
      attention: { toy: phase === 1 ? 0.9 : 0.1, food: phase === 0 ? 0.8 : 0.05, owner: 0.2 },
      foodScent: phase === 0 ? 0.75 : 0.05
    };
    const stimuli = mergeSceneSensoryInputs(near, {
      sound: phase === 3 ? 0.7 : 0.1,
      touch: phase === 2 ? 0.65 : 0.08
    });
    const state = {
      hunger: (i * 17) % 101,
      energy: 35 + ((i * 11) % 66),
      curiosity: (i * 13) % 101,
      stress: (i * 7) % 61
    };
    const action = brain.step(0.01, state, near, stimuli);
    assert.ok(actions.has(action));
    if (i % 5 === 0) brain.learn(action, (phase % 2 === 0) ? 0.35 : -0.2);

    assert.ok(Object.values(brain.regions).every(Number.isFinite));
    assert.ok(Object.values(brain.regions).every(value => value >= 0 && value <= 1));
    assert.ok(Object.values(brain.sensoryInputs).every(Number.isFinite));
    assert.ok(Object.values(brain.sensoryInputs).every(value => value >= 0 && value <= 1));
    assert.ok(Object.values(brain.activity).every(Number.isFinite));
    assert.ok(Object.values(brain.activity).every(value => value >= 0 && value <= 1));
    assert.ok(Object.values(brain.rates).every(Number.isFinite));
    assert.ok(Object.values(brain.values).every(value => Number.isFinite(value) && value >= -1 && value <= 1));
    assert.ok(Object.values(brain.personality).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    for (const weights of Object.values(brain.weights)) {
      assert.ok(Object.values(weights).every(value => Number.isFinite(value) && value >= -1 && value <= 1.5));
    }
    assert.ok(Object.values(brain.habits).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
  }
  const replayed = brain.consolidateSleep();
  assert.ok(replayed >= 0 && replayed <= 32);
  assert.ok(brain.longTerm.length <= 400);
  assert.ok(Object.values(brain.regions).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
});

test("scene sensory merge is non-mutating and preserves unrelated channel references", () => {
  const metadata = Object.freeze({ source: "test-fixture" });
  const attention = Object.freeze({ toy: 0.7, food: 0.2, owner: 0.1 });
  const near = Object.freeze({ attention, foodScent: 0.6 });
  const current = Object.freeze({ sound: 0.4, touch: 0.3, metadata });
  const nearBefore = JSON.stringify(near);
  const currentBefore = JSON.stringify(current);

  const merged = mergeSceneSensoryInputs(near, current);

  assert.equal(JSON.stringify(near), nearBefore);
  assert.equal(JSON.stringify(current), currentBefore);
  assert.equal(merged.metadata, metadata);
  assert.equal(merged.sound, 0.4);
  assert.equal(merged.touch, 0.3);
  assert.equal(merged.visual, 0.7);
  assert.equal(merged.smell, 0.6);
  assert.notEqual(merged, current);
});
