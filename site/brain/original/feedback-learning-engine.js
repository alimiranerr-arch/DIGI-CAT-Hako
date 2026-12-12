const ACTIONS = new Set(["eat", "play", "rest", "explore"]);
const clamp = (value, min = 0, max = 1) =>
  Math.max(min, Math.min(max, Number(value)));

const finiteUnit = value => Number.isFinite(value) && value >= 0 && value <= 1;

/**
 * Correlates measured renderer feedback with issued semantic commands.
 * Feedback is outcome metadata only; it can never write rig transforms.
 */
export class FeedbackLearningEngine {
  constructor({ brain, maxPending = 64, maxProcessed = 256 } = {}) {
    if (!brain || typeof brain.learn !== "function") {
      throw new TypeError("FeedbackLearningEngine requires a brain with learn(action, reward)");
    }
    if (!Number.isInteger(maxPending) || maxPending < 1 ||
        !Number.isInteger(maxProcessed) || maxProcessed < 1) {
      throw new RangeError("history limits must be positive integers");
    }
    this.brain = brain;
    this.maxPending = maxPending;
    this.maxProcessed = maxProcessed;
    this.pending = new Map();
    this.processed = new Set();
    this.latestSequence = 0;
    this.metrics = { accepted: 0, rejected: 0, duplicates: 0, lastReward: 0 };
  }

  registerCommand(command) {
    if (!command || !Number.isSafeInteger(command.sequence) ||
        command.sequence < 1 || !ACTIONS.has(command.intent)) return false;
    if (command.sequence <= this.latestSequence || this.pending.has(command.sequence) ||
        this.processed.has(command.sequence)) return false;

    this.latestSequence = command.sequence;
    this.pending.set(command.sequence, command.intent);
    while (this.pending.size > this.maxPending) {
      const oldest = this.pending.keys().next().value;
      this.pending.delete(oldest);
    }
    return true;
  }

  submitFeedback(feedback) {
    const sequence = feedback?.commandSequence;
    if (!Number.isSafeInteger(sequence) || sequence < 1) {
      return this.#reject("invalid-sequence");
    }
    if (this.processed.has(sequence)) {
      this.metrics.duplicates++;
      return { accepted: false, reason: "duplicate" };
    }
    const action = this.pending.get(sequence);
    if (!action) return this.#reject(sequence <= this.latestSequence ? "stale-or-unknown" : "unknown-command");

    const { completed = false, interrupted = false, rejected = false,
      obstacle = false, capabilityFailure = false, stability = 0.5 } = feedback;
    if ([completed, interrupted, rejected, obstacle, capabilityFailure].some(v => typeof v !== "boolean") ||
        !finiteUnit(stability) ||
        (completed && (interrupted || rejected)) ||
        (rejected && interrupted)) {
      return this.#reject("invalid-feedback");
    }

    let reward = (completed ? 0.45 : 0) +
      (stability - 0.5) * 0.4 -
      (interrupted ? 0.25 : 0) -
      (rejected ? 0.4 : 0) -
      (obstacle ? 0.15 : 0) -
      (capabilityFailure ? 0.3 : 0);
    reward = clamp(reward, -1, 1);

    this.pending.delete(sequence);
    this.processed.add(sequence);
    while (this.processed.size > this.maxProcessed) {
      this.processed.delete(this.processed.values().next().value);
    }
    this.brain.learn(action, reward);
    this.metrics.accepted++;
    this.metrics.lastReward = reward;
    return { accepted: true, sequence, action, reward };
  }

  #reject(reason) {
    this.metrics.rejected++;
    return { accepted: false, reason };
  }

  snapshot() {
    return {
      pendingSequences: [...this.pending.keys()],
      processedSequences: [...this.processed],
      latestSequence: this.latestSequence,
      metrics: { ...this.metrics }
    };
  }

  reset() {
    this.pending.clear();
    this.processed.clear();
    this.latestSequence = 0;
    this.metrics = { accepted: 0, rejected: 0, duplicates: 0, lastReward: 0 };
  }
}
