import test from "node:test";
import assert from "node:assert/strict";
import {
  FELINE_CORTICAL_FIRING_REFERENCE,
  getFelineFiringClass,
  auditFelineFiringReference
} from "./cat-feline-firing-reference.js";

test("feline firing reference has traceable source links and explicit limits", () => {
  const report = auditFelineFiringReference();
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.equal(report.classCount, 5);
  assert.equal(report.sourceCount, 3);
  assert.equal(report.calibrationStatus, "reference_only_not_parameter_fitted");
  assert.equal(report.biologicalValidation, "reference_integrity_only");
  assert.ok(FELINE_CORTICAL_FIRING_REFERENCE.interpretationLimits.length >= 4);
});

test("firing classes remain scoped to the feline areas actually reported", () => {
  assert.deepEqual(getFelineFiringClass("chattering").observedIn, ["primary_visual_cortex"]);
  assert.ok(getFelineFiringClass("narrow_spiking_pyramidal").observedIn.includes("motor_cortex"));
  assert.equal(getFelineFiringClass("unknown"), null);
});

test("audit catches invented or missing source references", () => {
  const broken = {
    ...FELINE_CORTICAL_FIRING_REFERENCE,
    classes: {
      bad: {
        label: "Bad",
        observedIn: ["unknown_area"],
        evidence: "direct_feline_electrophysiology",
        sources: ["not-a-real-source"]
      }
    }
  };
  const report = auditFelineFiringReference(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(error => error.includes("unknown source")));
});

test("audit rejects classes without area or evidence provenance", () => {
  const broken = {
    ...FELINE_CORTICAL_FIRING_REFERENCE,
    classes: { incomplete: { label: "Incomplete", observedIn: [], sources: [], evidence: "guess" } }
  };
  const report = auditFelineFiringReference(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.length >= 3);
});
