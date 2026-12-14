import test from "node:test";
import assert from "node:assert/strict";
import { PawContactEstimator } from "../site/brain/original/paw-contact-estimator.js";

test("reports four paws and no contact when sensor readings are absent", () => {
  const result = new PawContactEstimator({ smoothing: 0 }).update({}, 1 / 60);
  assert.equal(Object.keys(result.paws).length, 4);
  assert.equal(result.contactCount, 0);
  assert.equal(result.sensorDataPresent, false);
  assert.equal(result.supportAvailable, false);
});

test("detects contact from pressure and reports independent paw states", () => {
  const estimator = new PawContactEstimator({ smoothing: 0 });
  const result = estimator.update({
    leftFront: { pressure: 0.9 },
    rightFront: { pressure: 0.1 },
    leftHind: { pressure: 0.8 },
    rightHind: { pressure: 0.2 }
  }, 1 / 60);
  assert.equal(result.paws.leftFront.contact, true);
  assert.equal(result.paws.rightFront.contact, false);
  assert.equal(result.paws.leftHind.contact, true);
  assert.equal(result.contactCount, 2);
  assert.equal(result.supportAvailable, true);
});

test("uses hysteresis to avoid rapid contact toggling near threshold", () => {
  const estimator = new PawContactEstimator({ smoothing: 0 });
  estimator.update({ leftFront: { pressure: 0.7 } }, 1 / 60);
  assert.equal(estimator.update({ leftFront: { pressure: 0.5 } }, 1 / 60).paws.leftFront.contact, true);
  assert.equal(estimator.update({ leftFront: { pressure: 0.3 } }, 1 / 60).paws.leftFront.contact, false);
});

test("smooths readings and contains invalid numeric values", () => {
  const estimator = new PawContactEstimator({ smoothing: 10 });
  const result = estimator.update({
    leftFront: { pressure: Number.NaN },
    rightFront: { pressure: Number.POSITIVE_INFINITY, slip: true }
  }, Number.NaN);
  for (const paw of Object.values(result.paws)) {
    assert.ok(Number.isFinite(paw.confidence));
    assert.ok(paw.confidence >= 0 && paw.confidence <= 1);
  }
  assert.equal(result.paws.rightFront.slip, true);
});

test("rejects invalid thresholds and reset clears contact state", () => {
  assert.throws(() => new PawContactEstimator({ offThreshold: 0.8, onThreshold: 0.5 }), TypeError);
  const estimator = new PawContactEstimator({ smoothing: 0 });
  estimator.update({ leftFront: { contact: true } }, 1 / 60);
  estimator.reset();
  assert.equal(estimator.update({}, 1 / 60).paws.leftFront.contact, false);
});
