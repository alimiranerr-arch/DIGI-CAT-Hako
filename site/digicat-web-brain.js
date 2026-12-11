import { CognitiveCatBrain } from "./brain/original/cognitive-brain.js";

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number(value) || 0));
const brain = new CognitiveCatBrain();
let previousAction = "explore";
let totalDecisions = 0;
let ready = false;

function getAction(observationJson) {
  if (!ready) return 0;
  const observation = JSON.parse(observationJson || "{}");
  const fractions = Array.isArray(observation.rayFractions) ? observation.rayFractions : [];
  const tags = Array.isArray(observation.rayTags) ? observation.rayTags : [];
  const midpoint = Math.floor(fractions.length / 2);
  const left = fractions.slice(0, midpoint);
  const right = fractions.slice(midpoint);
  const average = values => values.length ? values.reduce((sum, value) => sum + clamp(value), 0) / values.length : 0.5;
  const leftClearance = average(left);
  const rightClearance = average(right);
  const obstacle = fractions.length ? 1 - Math.min(...fractions.map(value => clamp(value))) : 0;
  const tagText = tags.join(" ").toLowerCase();
  const food = /food|reward|goal|apple|banana/.test(tagText) ? 1 : 0;
  const toy = /toy|ball|play/.test(tagText) ? 1 : 0;
  const threat = /hazard|danger|lava|enemy|death/.test(tagText) ? 0.8 : 0;
  const novelty = fractions.length
    ? clamp(fractions.reduce((sum, value) => sum + Math.abs(clamp(value) - 0.5), 0) / fractions.length * 2)
    : 0.12;
  const targetX = clamp(rightClearance - leftClearance, -1, 1);

  const reward = clamp(Number(observation.reward) || 0, -1, 1);
  if (totalDecisions > 0 && reward !== 0) brain.learn(previousAction, reward);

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
    targetX,
    targetZ: 0,
    blockedGoal: obstacle > 0.85 ? 0.5 : 0
  }, { visual: novelty });

  previousAction = result.action;
  totalDecisions += 1;

  const movement = result.movement || {};
  const speed = clamp(movement.speed);
  const turn = Number(movement.turn) || 0;
  const forward = speed > 0.035 ? 1 : 0;
  const rotate = turn > 0.12 ? 1 : turn < -0.12 ? 2 : 0;
  return (forward & 3) | ((rotate & 3) << 2);
}

window.DIGICATWebBrain = {
  getAction,
  get ready() { return ready; },
  get decisions() { return totalDecisions; },
  snapshot() { return brain.snapshot(); }
};

ready = true;
window.dispatchEvent(new CustomEvent("digicat-web-brain-ready"));
