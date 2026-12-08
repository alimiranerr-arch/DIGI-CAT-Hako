import test from "node:test";
import assert from "node:assert/strict";
import { CAT_ANATOMICAL_EVIDENCE, CAT_EVIDENCE_SOURCES, auditCatAnatomicalEvidence } from "./cat-anatomical-evidence.js";

test("anatomical evidence registry has traceable sources and valid evidence labels",()=>{
  const result=auditCatAnatomicalEvidence();
  assert.equal(result.valid,true,result.errors.join("; "));
  assert.equal(result.checkedRecords,CAT_ANATOMICAL_EVIDENCE.length);
  assert.equal(result.sourceCount,1);
  assert.equal(CAT_EVIDENCE_SOURCES.jardim_messeder_2017.sampleSize,1);
});

test("derived cortex count records its arithmetic derivation",()=>{
  const record=CAT_ANATOMICAL_EVIDENCE.find(item=>item.id==="cerebral_cortex_neuron_count");
  assert.equal(record.evidenceStatus,"derived_estimate");
  assert.match(record.derivation,/249,830,000/);
});

test("unreported regional counts remain null",()=>{
  for(const id of ["olfactory_bulb_neuron_count","thalamus_neuron_count","hypothalamus_neuron_count","basal_ganglia_neuron_count","midbrain_neuron_count","pons_neuron_count","medulla_neuron_count"]){
    const record=CAT_ANATOMICAL_EVIDENCE.find(item=>item.id===id);
    assert.equal(record.quantity,null,id);
  }
});

test("audit rejects missing sources, duplicate IDs and invented missing counts",()=>{
  const records=[
    {...CAT_ANATOMICAL_EVIDENCE[0],sourceId:"missing_source"},
    {...CAT_ANATOMICAL_EVIDENCE[1],id:"duplicate"},
    {...CAT_ANATOMICAL_EVIDENCE[2],id:"duplicate"},
    {...CAT_ANATOMICAL_EVIDENCE.find(item=>item.id==="thalamus_neuron_count"),quantity:123}
  ];
  const result=auditCatAnatomicalEvidence(records);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(error=>error.includes("unknown source")));
  assert.ok(result.errors.some(error=>error.includes("duplicate evidence id")));
  assert.ok(result.errors.some(error=>error.includes("must remain null")));
});

test("audit rejects a derived estimate without its derivation",()=>{
  const record={...CAT_ANATOMICAL_EVIDENCE.find(item=>item.id==="cerebral_cortex_neuron_count"),derivation:" "};
  const result=auditCatAnatomicalEvidence([record]);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(error=>error.includes("require a derivation note")));
});
