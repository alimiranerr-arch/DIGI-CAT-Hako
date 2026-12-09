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
