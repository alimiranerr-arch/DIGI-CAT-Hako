import test from "node:test";
import assert from "node:assert/strict";
import { CognitiveCatBrain } from "./cognitive-brain.js";

function brain(){
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
  return new CognitiveCatBrain();
}

test("reward updates the features from the action being rewarded",()=>{
  const b=brain();
  b.step(.016,{hunger:0,energy:90,curiosity:100,stress:0},{toy:1,novelty:.8});
  const playFeatures={...b.lastFeatures};
  assert.equal(b.lastAction,"play");
  b.step(.016,{hunger:100,energy:80,curiosity:0,stress:0},{food:1});
  const before=b.weights.play.curiosity;
  b.learn("play",1);
  assert.ok(b.weights.play.curiosity>before);
  assert.equal(b.featuresByAction.play.curiosity,playFeatures.curiosity);
});

test("reward and learned weights stay bounded",()=>{
  const b=brain();
  b.step(.016,{hunger:0,energy:90,curiosity:100,stress:0},{toy:1});
  for(let i=0;i<100;i++)b.learn("play",100);
  assert.ok(b.values.play<=1&&b.values.play>=-1);
  for(const weight of Object.values(b.weights.play))assert.ok(weight<=2&&weight>=-1);
});

test("invalid actions do not change the model",()=>{
  const b=brain(),before=JSON.stringify(b.weights);
  b.learn("fly",1);
  assert.equal(JSON.stringify(b.weights),before);
});

test("3D lab compatibility exposes bounded neuron populations and live metrics",()=>{
  const b=brain();
  const chosen=b.step(.016,{hunger:70,energy:30,curiosity:50,stress:20},{food:.8});
  assert.ok(["eat","play","rest","explore"].includes(chosen));
  assert.equal(b.populations[chosen].length,24);
  const snap=b.snapshot();
  for(const action of ["eat","play","rest","explore"]){
    assert.equal(snap.activity[action],b.activity[action]);
    assert.ok(snap.activity[action]>=0&&snap.activity[action]<=1);
    assert.ok(snap.spikes[action]>=0);
    assert.ok(snap.rates[action]>=0);
    for(const neuron of b.populations[action]){
      assert.ok(neuron.v>=0&&neuron.v<=1.5);
      assert.ok(neuron.refrac>=0);
    }
  }
});

test("population metrics remain finite during repeated simulation steps",()=>{
  const b=brain();
  for(let i=0;i<1200;i++)b.step(1/60,{hunger:i%100,energy:100-(i%100),curiosity:55,stress:15},{toy:.4,food:.2,rest:.3});
  const snap=b.snapshot();
  for(const action of ["eat","play","rest","explore"]){
    assert.ok(Number.isFinite(snap.activity[action]));
    assert.ok(Number.isFinite(snap.rates[action]));
    assert.ok(Number.isFinite(snap.spikes[action]));
  }
});

import { CAT_NEURON_ATLAS, getVirtualNeuronCount } from "./cat-neuron-atlas.js";

test("cat neuron atlas keeps sourced counts and scaled virtual populations",()=>{
  assert.equal(CAT_NEURON_ATLAS.totalBrainNeurons.value,1_215_210_000);
  assert.equal(CAT_NEURON_ATLAS.regions.cerebral_cortex.neurons,241_780_000);
  assert.equal(getVirtualNeuronCount("cerebral_cortex"),242);
  assert.equal(getVirtualNeuronCount("cerebellum"),943);
  assert.equal(getVirtualNeuronCount("hippocampus"),8);
  assert.equal(getVirtualNeuronCount("rest_of_brain"),22);
  const b=brain();
  const atlas=b.snapshot().neuronAtlas;
  assert.equal(atlas.species,"Felis catus");
  assert.equal(b.snapshot().virtualNeuronCounts.cerebellum,943);\n  assert.equal(b.snapshot().virtualNeuronCounts.hippocampus,8);\n  assert.equal(b.snapshot().virtualNeuronCounts.rest_of_brain,22);
});

test("unpublished regional neuron counts are never fabricated as zero",()=>{
  for(const key of ["olfactory_bulb","thalamus","hypothalamus","basal_ganglia","midbrain","pons","medulla"]){
    assert.equal(CAT_NEURON_ATLAS.regions[key].neurons,null);
    assert.ok(CAT_NEURON_ATLAS.regions[key].confidence.includes("no_separate_count") || CAT_NEURON_ATLAS.regions[key].confidence==="not_measured_in_cat_sample");
  }
});

test("scaled anatomical populations represent every measured neuron",()=>{
  const b=brain();
  const populations=b.anatomicalPopulations;
  const represented=Object.values(populations).flat().reduce((sum,unit)=>sum+unit.representedNeurons,0);
  assert.ok(Math.abs(represented-CAT_NEURON_ATLAS.totalBrainNeurons.value)<=10_000); // source table rounds regional values
  assert.equal(populations.cerebral_cortex.length,242);
  assert.equal(populations.hippocampus.length,9);
  assert.equal(populations.cerebellum.length,943);
  assert.equal(populations.rest_of_brain.length,23);
  b.step(.016,{hunger:40,energy:60,curiosity:80,stress:10},{toy:.7,food:.2,rest:.4});
  for(const units of Object.values(b.anatomicalPopulations)){
    for(const unit of units){
      assert.ok(unit.activation>=0&&unit.activation<=1);
      assert.ok(unit.spikes>=0);
      assert.ok(unit.representedNeurons>0&&unit.representedNeurons<=1_000_000);
    }
  }
});
