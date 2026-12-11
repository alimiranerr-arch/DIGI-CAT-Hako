import test from "node:test";
import assert from "node:assert/strict";
import { CAT_SYNAPSE_MAP, CatSynapseNetwork } from "./cat-synapse-network.js";

test("every software synapse edge declares its evidence and coefficient meaning", () => {
  assert.equal(CAT_SYNAPSE_MAP.length, 18);
  for (const edge of CAT_SYNAPSE_MAP) {
    assert.equal(edge.weightMeaning, "simulation_gain_not_measured_connection_strength");
    assert.equal(edge.evidenceStatus, "computational_proxy_unvalidated");
    assert.equal(edge.catlasMapping, "not_assigned");
    assert.deepEqual(edge.sourceIds, []);
    assert.match(edge.interpretation, /no parcel-specific feline endpoint/i);
    assert.ok(Number.isFinite(edge.weight));
  }
});

test("evidence annotations do not change network dynamics or snapshot shape", () => {
  const network = new CatSynapseNetwork();
  const state = network.step({ visual_cortex: 1 }, 0.016);
  assert.ok(Number.isFinite(state.visual_cortex));
  const snapshot = network.snapshot();
  assert.equal(snapshot.synapses, 18);
  assert.equal(snapshot.excitatory + snapshot.inhibitory, 18);
});
