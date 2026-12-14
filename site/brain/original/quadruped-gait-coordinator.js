// Configurable phase coordinator for four-limb locomotion.
// Phase offsets are explicit configuration, not a claim of validated feline biomechanics.
const finite = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};
const clamp01 = value => Math.max(0, Math.min(1, finite(value)));

export const DEFAULT_LIMB_ORDER = Object.freeze([
  "leftFront",
  "rightFront",
  "leftHind",
  "rightHind"
]);

export class QuadrupedGaitCoordinator {
  constructor({
    limbOrder = DEFAULT_LIMB_ORDER,
    phaseOffsets = {
      walk: [0, 0.5, 0.75, 0.25],
      trot: [0, 0.5, 0.5, 0]
    },
    dutyFactors = { walk: 0.72, trot: 0.58 }
  } = {}) {
    if (!Array.isArray(limbOrder) || limbOrder.length !== 4 ||
        new Set(limbOrder).size !== 4 ||
        limbOrder.some(name => typeof name !== "string" || !name.trim())) {
      throw new TypeError("limbOrder must contain four unique non-empty names");
    }
    this.limbOrder = [...limbOrder];
    this.phaseOffsets = {};
    this.dutyFactors = {};
    for (const [gait, offsets] of Object.entries(phaseOffsets || {})) {
      if (!Array.isArray(offsets) || offsets.length !== 4 ||
          offsets.some(value => !Number.isFinite(Number(value)))) {
        throw new TypeError(`phaseOffsets for ${gait} must contain four finite values`);
      }
      this.phaseOffsets[gait] = offsets.map(value => ((Number(value) % 1) + 1) % 1);
    }
    for (const [gait, factor] of Object.entries(dutyFactors || {})) {
      this.dutyFactors[gait] = Math.max(0.05, Math.min(0.95, finite(factor, 0.7)));
    }
  }

  update({ gait = "idle", gaitPhase = 0, speed = 0 } = {}) {
    const phase = ((finite(gaitPhase) % 1) + 1) % 1;
    const normalizedSpeed = clamp01(speed);
    const offsets = this.phaseOffsets[gait];
    const dutyFactor = this.dutyFactors[gait] ?? 0.7;
    const active = gait !== "idle" && normalizedSpeed > 0.001 && Array.isArray(offsets);
    const limbs = {};

    this.limbOrder.forEach((name, index) => {
      const limbPhase = active ? (phase + offsets[index]) % 1 : 0;
      limbs[name] = Object.freeze({
        phase: limbPhase,
        stance: active && limbPhase < dutyFactor ? 1 : 0,
        swing: active && limbPhase >= dutyFactor ? 1 : 0
      });
    });

    return Object.freeze({
      gait: active ? gait : "idle",
      active,
      speed: normalizedSpeed,
      limbs: Object.freeze(limbs)
    });
  }
}
