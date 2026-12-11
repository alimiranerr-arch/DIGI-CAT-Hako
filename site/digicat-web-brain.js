import { CognitiveCatBrain } from "./brain/original/cognitive-brain.js";

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number(value) || 0));
const average = values => values.length ? values.reduce((sum, value) => sum + clamp(value), 0) / values.length : 1;
const brain = new CognitiveCatBrain();
let previousAction = "explore";
let totalDecisions = 0;
let ready = false;

// Keep the same high-level intent -> two-branch discrete action policy as
// integrations/animal_ai/run_digicat.py::motor_action.
function mapIntentToAnimalAI(intent, clearance, step) {
  const center = clearance.length ? clearance[Math.floor(clearance.length / 2)] : 1;
  const middle = Math.floor(clearance.length / 2);
  const left = average(clearance.slice(0, middle));
  const right = average(clearance.slice(middle + 1));

  if (intent === "rest" && step % 3 === 0) return 0;
  if (center < 0.16) {
    const rotate = left >= right ? 2 : 1;
    return 1 | (rotate << 2);
  }
  if (center < 0.30) {
    const rotate = left >= right ? 2 : 1;
    return rotate << 2;
  }
  if (intent === "play") {
    const rotate = step % 2 === 0 ? 1 : 2;
    return 1 | (rotate << 2);
  }
  return 1;
}

function getAction(observationJson) {
  if (!ready) return 0;
  const observation = JSON.parse(observationJson || "{}");
  const fractions = Array.isArray(observation.rayFractions) ? observation.rayFractions.map(value => clamp(value)) : [];
  const tags = Array.isArray(observation.rayTags) ? observation.rayTags : [];
  const normalizedTags = tags.map(tag => String(tag).trim().toLowerCase());
  const hasTag = (...names) => normalizedTags.some(tag => names.includes(tag));
  const obstacle = fractions.length ? 1 - Math.min(...fractions) : 0;
  // Use Animal-AI's actual prefab tags. In particular, never mistake badGoal
  // or DecoyGoal for a positive food/reward cue.
  const threat = hasTag("badgoal", "badgoalmulti", "deathzone", "hotzone", "decoygoal", "decoygoalbounce") ? 0.8 : 0;
  const food = hasTag("goodgoal", "goodgoalmulti") ? 1 : 0;
  const toy = hasTag("movable", "toy", "ball", "play") ? 1 : 0;
  const novelty = fractions.length
    ? clamp(fractions.reduce((sum, value) => sum + Math.abs(value - 0.5), 0) / fractions.length * 2)
    : 0.12;
  const reward = clamp(observation.reward, -1, 1);

  if (totalDecisions > 0) brain.learn(previousAction, reward);

  const result = brain.stepDetailed(0.02, {
    hunger: 0,
    energy: clamp((Number(observation.health) || 0) / 100) * 100,
    stress: threat * 100
  }, {
    food,
    toy,
    rest: 0,
    novelty,
    threat,
    safe: 1 - threat,
    obstacle,
    proximity: obstacle,
    balance: clamp(1 - Math.abs(Number(observation.velocityY) || 0)),
    targetX: 0,
    targetZ: 0,
    blockedGoal: obstacle > 0.85 ? 0.5 : 0
  }, { visual: clamp(observation.visualSignal ?? novelty) });

  previousAction = result.action;
  const packed = mapIntentToAnimalAI(result.action, fractions, totalDecisions);
  totalDecisions += 1;
  return packed;
}

window.DIGICATWebBrain = {
  getAction,
  get ready() { return ready; },
  get decisions() { return totalDecisions; },
  snapshot() { return brain.snapshot(); }
};

ready = true;
window.dispatchEvent(new CustomEvent("digicat-web-brain-ready"));
