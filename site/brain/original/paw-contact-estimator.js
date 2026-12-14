// Converts optional per-paw sensor readings into stable contact estimates.
// This is a sensor adapter, not a physics simulation or a claim of real ground contact.
export const PAW_NAMES = Object.freeze(["leftFront", "rightFront", "leftHind", "rightHind"]);

const finite = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};
const clamp01 = value => Math.max(0, Math.min(1, finite(value)));

export class PawContactEstimator {
  constructor({ onThreshold = 0.6, offThreshold = 0.35, smoothing = 12 } = {}) {
    if (!Number.isFinite(onThreshold) || !Number.isFinite(offThreshold) ||
        onThreshold < 0 || onThreshold > 1 || offThreshold < 0 ||
        offThreshold > onThreshold || offThreshold > 1) {
      throw new TypeError("contact thresholds must satisfy 0 <= offThreshold <= onThreshold <= 1");
    }
    if (!Number.isFinite(smoothing) || smoothing < 0) {
      throw new TypeError("smoothing must be a finite non-negative number");
    }
    this.onThreshold = onThreshold;
    this.offThreshold = offThreshold;
    this.smoothing = smoothing;
    this.states = Object.fromEntries(PAW_NAMES.map(name => [name, { contact: false, confidence: 0 }]));
  }

  update(readings = {}, dt = 1 / 60) {
    const safeDt = Math.max(0, Math.min(0.05, finite(dt)));
    const alpha = this.smoothing === 0 ? 1 : 1 - Math.exp(-this.smoothing * safeDt);
    const paws = {};

    for (const name of PAW_NAMES) {
      const reading = readings && typeof readings === "object" ? readings[name] : null;
      const sample = reading && typeof reading === "object"
        ? clamp01(reading.pressure ?? reading.confidence ?? (reading.contact === true ? 1 : 0))
        : 0;
      const state = this.states[name];
      state.confidence += (sample - state.confidence) * alpha;
      if (!state.contact && state.confidence >= this.onThreshold) state.contact = true;
      else if (state.contact && state.confidence <= this.offThreshold) state.contact = false;
      paws[name] = Object.freeze({
        contact: state.contact,
        confidence: state.confidence,
        pressure: sample,
        slip: reading?.slip === true
      });
    }

    const contacts = PAW_NAMES.reduce((sum, name) => sum + (paws[name].contact ? 1 : 0), 0);
    const averageConfidence = PAW_NAMES.reduce((sum, name) => sum + paws[name].confidence, 0) / PAW_NAMES.length;
    return Object.freeze({
      paws: Object.freeze(paws),
      contactCount: contacts,
      averageConfidence,
      supportAvailable: contacts >= 2,
      sensorDataPresent: PAW_NAMES.some(name => readings?.[name] != null)
    });
  }

  reset() {
    for (const name of PAW_NAMES) this.states[name] = { contact: false, confidence: 0 };
  }
}
