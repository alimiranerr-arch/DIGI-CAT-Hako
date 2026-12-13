import test from "node:test";
import assert from "node:assert/strict";
import { CognitiveCatBrain, REGION_LABELS } from "./cognitive-brain.js";
import { CognitiveCatBrain as BrowserCognitiveCatBrain } from "../../site/brain/original/cognitive-brain.js";
import { CatSynapseNetwork } from "./cat-synapse-network.js";
import { CatBiophysicalNeuronNetwork, nmdaVoltageBlock, applySynapticPlasticity, CAT_NEURAL_PATHWAYS } from "./cat-biophysical-neurons.js";
import { CatSensorySystem } from "./cat-sensory-system.js";
import { CatMemorySystem } from "./cat-memory-system.js";
import { CatEmotionNeedsSystem } from "./cat-emotion-needs-system.js";
import { CatMotorSystem } from "../../site/brain/original/cat-motor-system.js";
import { CatSleepSystem } from "./cat-sleep-system.js";
import { CatHomeostasisSystem } from "./cat-homeostasis-system.js";
import { CatInstinctSystems } from "./cat-instinct-systems.js";
import { CatCognitionSystems } from "./cat-cognition-systems.js";
import { CatWorldLearningSystems } from "./cat-world-learning-systems.js";
import { CatLifeExperienceSystems } from "./cat-life-experience-systems.js";
import { CatPredictiveLearningSystem } from "../../site/brain/original/cat-predictive-learning-system.js";
import { CatNetworkIntegration } from "./cat-network-integration.js";
import { runCatBehaviorValidation } from "./cat-behavior-validation.js";
import { validateCatObservationDataset, evaluateCatObservationDataset, CAT_OBSERVATION_DATASET_SCHEMA, adaptCrCdActionAnnotation, validateCatObservationSplit } from "./cat-empirical-validation.js";
import { CatVideoSensorBridge } from "../../site/cat-video-sensor-bridge.js";

function brain(){
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
  return new CognitiveCatBrain();
}

test("browser brain registry contains exactly 14 unique region indicators",()=>{
  const keys=Object.keys(REGION_LABELS);
  assert.equal(keys.length,14);
  assert.equal(new Set(keys).size,14);
  const b=brain();
  assert.deepEqual(Object.keys(b.regions),keys);
  b.step(.016,{hunger:35,energy:75,curiosity:60,stress:10},{food:.2,toy:.3});
  for(const key of keys){
    assert.ok(Number.isFinite(b.regions[key]),`${key} must be finite`);
    assert.ok(b.regions[key]>=0&&b.regions[key]<=1,`${key} must remain in [0,1]`);
  }
});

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
  assert.equal(getVirtualNeuronCount("hippocampus"),9);
  assert.equal(getVirtualNeuronCount("rest_of_brain"),23);
  const b=brain();
  const atlas=b.snapshot().neuronAtlas;
  assert.equal(atlas.species,"Felis catus");
  assert.equal(b.snapshot().virtualNeuronCounts.cerebellum,943);
  assert.equal(b.snapshot().virtualNeuronCounts.hippocampus,9);
  assert.equal(b.snapshot().virtualNeuronCounts.rest_of_brain,23);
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


test("integrated brain exposes all ten systems and detailed output",()=>{
  const b=brain();
  const result=b.stepDetailed(.016,{hunger:45,energy:75,curiosity:65,stress:12},{food:.2,toy:.7,novelty:.5,balance:.8},{sound:.5});
  assert.ok(["eat","play","rest","explore"].includes(result.action));
  assert.equal(result.state.version,"DIGI-CAT-Brain-1.0");
  for(const system of ["cells","regions","synapses","sensory","memory","emotions","movement","sleep","homeostasis"])assert.equal(result.state.systems[system],true);
  assert.ok(Number.isFinite(result.confidence));
  assert.ok(result.movement&&result.state.homeostasis&&result.state.sleep);
});

test("sensory channels accept bounded inputs",()=>{
  const s=new CatSensorySystem();
  s.step({visual:1,auditory:.8,touch:.7,smell:.6,balance:.5},.1);
  for(const value of Object.values(s.snapshot().channels))assert.ok(value>=0&&value<=1);
});

test("synapse network preserves 15 excitatory and 3 inhibitory links",()=>{
  const s=new CatSynapseNetwork();
  s.step({visual_cortex:1},.1);
  const snap=s.snapshot();
  assert.equal(snap.synapses,18);
  assert.equal(snap.excitatory,15);
  assert.equal(snap.inhibitory,3);
});

test("memory remains bounded and supports consolidation",()=>{
  const m=new CatMemorySystem();
  for(let i=0;i<100;i++)m.record(["eat","play","rest","explore"][i%4],{hunger:i/100},i*2);
  assert.equal(m.episodes.length,80);
  m.reinforce("play",1,{hunger:.2});
  assert.ok(m.consolidate()<=80);
});

test("emotion and need signals stay within zero and one",()=>{
  const e=new CatEmotionNeedsSystem();
  for(let i=0;i<200;i++)e.update({hunger:1,energy:0,novelty:1,threat:1,safe:0,externalStress:1,thirst:1},.1);
  for(const value of Object.values(e.snapshot()))assert.ok(value>=0&&value<=1);
});

test("motor system emits obstacle avoidance reflex",()=>{
  const m=new CatMotorSystem();
  const result=m.update("play",{energy:1,obstacle:.9},.1);
  assert.equal(result.reflex,"avoid-obstacle");
  assert.ok(result.speed<=.12);
});

test("sleep system triggers periodic memory consolidation",()=>{
  const s=new CatSleepSystem();
  let consolidate=false;
  for(let i=0;i<200;i++)consolidate ||= s.update("rest",.5,.25).consolidate;
  assert.equal(consolidate,true);
  assert.notEqual(s.snapshot().stage,"awake");
});

test("homeostasis signals remain finite and bounded",()=>{
  const h=new CatHomeostasisSystem();
  for(let i=0;i<300;i++)h.update({stress:.8,fear:.5,activity:.7,fatigue:.6},.1);
  for(const value of Object.values(h.snapshot()))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
});

test("motor command accessor and legacy step API both remain available",()=>{
  const b=brain();
  const action=b.step(.016,{hunger:70,energy:30,curiosity:50,stress:20},{food:.8});
  assert.ok(["eat","play","rest","explore"].includes(action));
  assert.equal(b.populations[action].length,24);
  assert.ok(["idle","slow-walk","walk","run"].includes(b.getMotorCommand().gait));
});


test("ten instinct systems expose bounded state and meaningful behavior signals",()=>{
  const i=new CatInstinctSystems();
  const s=i.update({
    hunting:{target:1,stalk:1,chase:.8,pounce:.7},
    whiskers:{proximity:1},
    auditory:{intensity:.9,direction:"left",familiarity:.2},
    grooming:{need:.8,active:.9},
    social:{owner:.9,familiar:.7,bond:.8,separation:.2},
    communication:{meow:.6,purr:.4,tail:.7,ear:.8},
    scent:{novelty:.8,familiarity:.5,food:.9,trail:.6},
    spatial:{mapConfidence:.8,distance:.4,jumpReadiness:.9,routeMemory:.7},
    territory:{familiarity:.9,markingNeed:.5,scratchNeed:.6,intrusion:.8},
    threatPain:{pain:.7,threat:.9}
  },.5);
  assert.equal(s.hunting.phase,"pounce");
  assert.equal(s.whiskers.contact,true);
  assert.equal(s.sound.direction,"left");
  assert.equal(s.grooming.phase,"grooming");
  assert.ok(s.social.ownerRecognition>0);
  assert.ok(s.communication.meow>0);
  assert.ok(s.scent.foodCue>0);
  assert.ok(s.spatial.jumpReadiness>0);
  assert.ok(s.territory.intrusion>0);
  assert.ok(s.threatPain.avoidance>0);
  assert.ok(s.events.length>0);
  for(const group of Object.values(s)){
    if(group&&typeof group==="object"&&!Array.isArray(group))
      for(const value of Object.values(group))if(typeof value==="number")assert.ok(value>=0&&value<=1);
  }
});

test("integrated brain accepts instinct inputs without breaking legacy step API",()=>{
  const b=brain();
  const action=b.step(.016,{hunger:30,energy:80,curiosity:60,stress:10},{
    prey:1,proximity:.3,soundDirection:"right",ownerRecognized:.8,
    foodScent:.7,mapConfidence:.6,threat:.2
  },{sound:.6,smell:.5});
  assert.ok(["eat","play","rest","explore"].includes(action));
  const snap=b.snapshot();
  assert.equal(snap.systems.instincts,true);
  for(const name of ["hunting","whiskers","soundDirection","grooming","socialRecognition","communication","scentMemory","spatialNavigation","territory","threatPain"])
    assert.equal(snap.systems[name],true);
  assert.ok(snap.instincts&&snap.instincts.hunting&&snap.instincts.threatPain);
});


test("ten higher cognition systems update focus and bounded signals",()=>{
  const system=new CatCognitionSystems();
  const s=system.update({
    bodyAwareness:.8,problemSolving:.9,attention:{toy:.2,food:.1,owner:.3,novelty:.7},
    longTermMemory:.85,curiosity:.9,humanGesture:.6,preference:.8,expectation:.9,
    socialLearning:.7,impulseControl:.75
  },.5);
  assert.equal(s.focus,"novelty");
  for(const key of ["bodyAwareness","problemSolving","attention","longTermMemory","curiosity","humanGesture","preference","expectation","socialLearning","impulseControl"])
    assert.ok(s[key]>=0&&s[key]<=1);
  assert.ok(s.events.includes("problem-solving-engaged"));
  assert.ok(s.events.includes("unexpected-outcome"));
});

test("integrated cognition is exposed and receives live decision context",()=>{
  const b=brain();
  b.step(.05,{hunger:25,energy:80,curiosity:90,stress:10},{
    food:.2,toy:.8,ownerRecognized:.7,novelty:.6,problemSolving:.8,
    humanGesture:.7,socialObservation:.5,expectation:.6
  });
  const snap=b.snapshot();
  assert.equal(snap.systems.cognition,true);
  for(const name of ["bodyAwareness","problemSolving","attention","longTermMemory","humanGesture","preference","expectation","socialLearning","impulseControl"])
    assert.equal(snap.systems[name],true);
  assert.ok(snap.cognition&&snap.cognition.attention>0);
  assert.equal(snap.cognition.focus,"toy");
});


test("world learning tracks hidden objects, associations, senses and personality",()=>{
  const world=new CatWorldLearningSystems();
  for(let i=0;i<3;i++)world.update({objectId:"toy",objectVisible:1,objectDistance:.2,action:"play",outcome:"reward",similarTaskSuccess:.8,mapCue:.9,x:2,z:3,targetVelocity:.7,socialResponse:.8,senses:{visual:.9,auditory:.6,smell:.3},uncertainty:.1,habitUse:.8,reward:1,novelty:.9,threat:.1,play:.9},.5);
  const hidden=world.update({objectId:"toy",objectVisible:0,objectDistance:1,action:"play",outcome:"reward",mapCue:.9,senses:{visual:0,auditory:.4},uncertainty:.2,novelty:.8,threat:.1,play:.9},.5);
  assert.ok(hidden.objectPermanence>0);
  assert.ok(hidden.causeEffectLearning>0);
  assert.ok(hidden.multisensoryFusion>0);
  assert.ok(hidden.personality.curiosity>=0&&hidden.personality.curiosity<=1);
  assert.equal(hidden.rememberedObjects,1);
  assert.ok(hidden.events.includes("searching-remembered-object"));
});

test("integrated brain exposes world learning and adaptive personality",()=>{
  const b=brain();
  b.step(.05,{hunger:20,energy:85,curiosity:80,stress:10},{
    toy:.9,objectVisible:.9,objectDistance:.2,objectId:"feather",
    outcome:"reward",similarTaskSuccess:.7,mapConfidence:.8,
    positionX:2,positionZ:1,targetVelocity:.5,socialResponse:.7,
    uncertainty:.15,play:.8
  },{visual:.9,sound:.5,smell:.3,touch:.2});
  const snap=b.snapshot();
  assert.equal(snap.systems.worldLearning,true);
  for(const key of ["objectPermanence","causeEffectLearning","generalization","worldModel","motionPrediction","socialFeedback","multisensoryFusion","uncertaintyManagement","habitDecay","personalityDevelopment"])
    assert.equal(snap.systems[key],true);
  assert.ok(snap.worldLearning&&snap.worldLearning.map);
  assert.ok(snap.personality&&typeof snap.personality.curiosity==="number");
});


test("life experience learns daily routine without counting every frame",()=>{
  const life=new CatLifeExperienceSystems();
  life.update({hour:7,routineEvent:"eat"},.1);
  life.update({hour:7.1,routineEvent:"eat"},.1);
  life.update({hour:8,routineEvent:"rest"},.1);
  const snap=life.snapshot();
  assert.equal(snap.routines.eat.count,1);
  assert.equal(snap.routines.rest.count,1);
  assert.equal(snap.dayPhase,"morning");
  assert.ok(snap.timeAwareness>0);
});

test("dream simulation uses recent experience during sleep",()=>{
  const life=new CatLifeExperienceSystems();
  for(let i=0;i<14;i++)life.update({event:"event-"+i},.2);
  for(let i=0;i<12;i++)life.update({sleeping:true,sleepDepth:1},.2);
  const snap=life.snapshot();
  assert.ok(snap.dreamActivity>.45);
  assert.ok(snap.dreams.length>0);
});

test("object manipulation is debounced and learns success",()=>{
  const life=new CatLifeExperienceSystems();
  life.update({objectId:"ball",manipulation:true,manipulationSuccess:1},.1);
  life.update({objectId:"ball",manipulation:true,manipulationSuccess:1},.1);
  assert.equal(life.snapshot().interactions.ball.touches,1);
  life.update({objectId:"ball",manipulation:false},.1);
  life.update({objectId:"ball",manipulation:true,manipulationSuccess:1},.1);
  assert.equal(life.snapshot().interactions.ball.touches,2);
});

test("person context and communication learn from social feedback",()=>{
  const life=new CatLifeExperienceSystems();
  life.update({personId:"owner",personPresent:true,personFamiliarity:.9,communicationResponse:.8},.2);
  life.update({personId:"owner",personPresent:true,personFamiliarity:.9,communicationResponse:.8},.2);
  const snap=life.snapshot();
  assert.equal(snap.people.owner.encounters,1);
  assert.ok(snap.personContext>0);
  assert.ok(snap.communicationLoop>0);
});

test("stress recovery and exploration strategy respond to safe conditions",()=>{
  const life=new CatLifeExperienceSystems();
  const snap=life.update({safe:true,stress:.1,safeExploration:.9,uncertainty:.1},.5);
  assert.ok(snap.stressRecovery>0);
  assert.ok(snap.explorationStrategy>0);
});

test("behavior chains and development history stay bounded",()=>{
  const life=new CatLifeExperienceSystems();
  for(const action of ["look","approach","paw","chase","rest","look","approach","paw","chase"])
    life.update({action,event:action+"-event"},.1);
  const snap=life.snapshot();
  assert.ok(snap.behaviorChain.length<=8);
  assert.ok(snap.behaviorChaining>0);
  assert.ok(snap.development>0);
});

test("life experience state exports and restores persistent learning",()=>{
  const life=new CatLifeExperienceSystems();
  life.update({hour:19,routineEvent:"play",event:"toy-play",personId:"owner",personPresent:true},.2);
  const restored=new CatLifeExperienceSystems(life.exportState()).snapshot();
  assert.equal(restored.hour,19);
  assert.equal(restored.routines.play.count,1);
  assert.equal(restored.recentHistory.length,1);
  assert.equal(restored.people.owner.encounters,1);
});

test("integrated brain exposes life experience systems and persists them on reward",()=>{
  let stored="";
  globalThis.localStorage={getItem:()=>null,setItem:(key,value)=>{stored=value;}};
  const b=new CognitiveCatBrain();
  b.step(.05,{hunger:20,energy:25,curiosity:80,stress:15},{
    hour:20,routineEvent:"rest",lifeEvent:"rest",sleeping:true,sleepDepth:.8,
    objectId:"feather",manipulation:true,manipulationSuccess:.9,
    ownerRecognized:.8,personId:"owner",personEvent:"owner-nearby",
    communicationResponse:.8,safeExploration:.7,uncertainty:.2
  },{visual:.5,sound:.5,touch:.5});
  const snap=b.snapshot();
  assert.equal(snap.systems.lifeExperience,true);
  for(const key of ["dreamSimulation","timeAwareness","routineLearning","objectManipulation","communicationLoop","explorationStrategy","stressRecovery","personContext","behaviorChaining","developmentHistory"])
    assert.equal(snap.systems[key],true);
  assert.ok(snap.lifeExperience&&snap.lifeExperience.routines.rest);
  assert.ok(snap.lifeExperience.interactionCount>0);
  b.learn("rest",.5);
  const saved=JSON.parse(stored);
  assert.ok(saved.lifeExperience);
  assert.equal(saved.lifeExperience.routines.rest.count,1);
});


test("brain reload restores saved life experience and routines",()=>{
  let stored=null;
  globalThis.localStorage={getItem:()=>stored,setItem:(key,value)=>{stored=value;}};
  const first=new CognitiveCatBrain();
  first.step(.05,{hunger:20,energy:80,curiosity:50,stress:5},{hour:18,routineEvent:"play",lifeEvent:"toy-play"});
  first.learn("play",.7);
  const second=new CognitiveCatBrain();
  const restored=second.snapshot().lifeExperience;
  assert.equal(restored.routines.play.count,1);
  assert.equal(restored.recentHistory.length,1);
  assert.equal(restored.recentHistory[0].event,"toy-play");
});


test("source-tracked feline anatomy reference is exposed without fabricated coordinates",()=>{
  const b=brain();
  const atlas=b.snapshot().anatomyReference;
  assert.equal(atlas.species,"Felis catus");
  assert.equal(atlas.corticalAtlas.mappedAreaCount,71);
  assert.equal(atlas.corticalAtlas.subjects,8);
  assert.equal(atlas.corticalAtlas.coordinateDataIncluded,false);
  assert.equal(atlas.whiteMatterAtlas.subjects,8);
  assert.equal(atlas.whiteMatterAtlas.tracts.length,9);
  assert.ok(atlas.macroRegions.some(region=>region.id==="thalamus"));
  assert.ok(atlas.provenanceRules.some(rule=>rule.includes("DTI")));
});

test("anatomy reference is immutable source metadata",()=>{
  const atlas=brain().snapshot().anatomyReference;
  assert.equal(Object.isFrozen(atlas),true);
  assert.equal(Object.isFrozen(atlas.whiteMatterAtlas),true);
  assert.equal(Object.isFrozen(atlas.whiteMatterAtlas.tracts),true);
});


test("CATLAS label table preserves all source rows and exact voxel index mapping",()=>{
  const b=brain();
  const atlas=b.snapshot().catlasLabels;
  assert.equal(atlas.totalLabelRows,155);
  assert.equal(atlas.corticalLabelRows,146);
  assert.equal(atlas.uniqueCorticalLabelCountInCurrentFile,73);
  assert.equal(b.getCatlasLabel(1).label,"Hipp");
  assert.equal(b.getCatlasLabel(1).hemisphere,"B");
  assert.equal(b.getCatlasLabel(10).label,"17");
  assert.equal(b.getCatlasLabel(10).hemisphere,"L");
  assert.equal(b.getCatlasLabel(11).label,"17");
  assert.equal(b.getCatlasLabel(11).hemisphere,"R");
  assert.equal(b.getCatlasLabel(0),null);
  assert.equal(b.getCatlasLabel(156),null);
});

test("CATLAS region lookup is case-insensitive and keeps bilateral hemispheres separate",()=>{
  const b=brain();
  const leftRight=b.findCatlasRegions("a1");
  assert.equal(leftRight.length,2);
  assert.deepEqual(leftRight.map(row=>row.hemisphere),["L","R"]);
  assert.ok(b.findCatlasRegions("hipp").some(row=>row.group==="subcortical_or_cerebellar"));
  assert.equal(b.snapshot().catlasLabels.notes.some(note=>note.includes("73 unique cortical")),true);
});


test("multi-compartment neuron network exposes soma dendrites axon and 96 modeled cells",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  const snap=n.snapshot();
  assert.equal(snap.totalNeurons,96);
  assert.ok(snap.totalSynapses>=300);
  assert.equal(Object.keys(n.byGroup).length,4);
  const cell=n.neurons[0];
  for(const key of ["soma","dendriteApical","dendriteBasal","axon","gExc","gInh","refractory","adaptation"])
    assert.ok(Number.isFinite(cell[key]));
});

test("conductance-based neurons spike under sustained drive and remain numerically stable",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<300;i++)n.step(.01,{eat:.9,play:.65,rest:.2,explore:.4},.2);
  const snap=n.snapshot();
  assert.ok(snap.totalSpikes>0);
  assert.equal(snap.totalNeurons,96);
  assert.ok(Number.isFinite(snap.meanSynapticWeight));
  assert.ok(snap.meanSynapticWeight>=0&&snap.meanSynapticWeight<=.4);
  for(const group of Object.values(snap.groups)){
    assert.ok(Number.isFinite(group.meanVoltage));
    assert.ok(Number.isFinite(group.meanRate));
    assert.ok(group.spikeCount>=0);
  }
});

test("inhibitory and excitatory synapses coexist and plasticity is bounded",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  assert.ok(n.synapses.some(s=>s.inhibitory));
  assert.ok(n.synapses.some(s=>!s.inhibitory));
  const before=n.snapshot().meanSynapticWeight;
  for(let i=0;i<80;i++)n.step(.01,{eat:.8,play:.2,rest:.1,explore:.1},1);
  for(const syn of n.synapses)assert.ok(Number.isFinite(syn.weight)&&syn.weight>=0&&syn.weight<=.4);
  assert.ok(Number.isFinite(before));
});

test("integrated cognitive brain drives biophysical neurons without breaking legacy API",()=>{
  const b=brain();
  const action=b.step(.05,{hunger:70,energy:35,curiosity:75,stress:15},{food:.8,toy:.4,novelty:.7});
  assert.ok(["eat","play","rest","explore"].includes(action));
  const snap=b.snapshot();
  assert.equal(snap.systems.neuronDynamics,true);
  assert.equal(snap.neuronalDynamics.totalNeurons,96);
  assert.equal(b.populations[action].length,24);
  assert.ok(Number.isFinite(snap.neuronalDynamics.meanSynapticWeight));
});


test("HH-inspired sodium and potassium gates stay finite and bounded",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<180;i++)n.step(.01,{eat:.9,play:.6,rest:.2,explore:.4},.1);
  for(const cell of n.neurons){
    for(const gate of [cell.m,cell.h,cell.n])assert.ok(Number.isFinite(gate)&&gate>=0&&gate<=1);
    assert.ok(Number.isFinite(cell.sodiumCurrent));
    assert.ok(Number.isFinite(cell.potassiumCurrent));
  }
  assert.ok(n.snapshot().totalSpikes>0);
});

test("neuron classes and myelinated axons expose distinct conduction delays",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  assert.ok(n.neurons.some(c=>c.type==="interneuron"));
  assert.ok(n.neurons.some(c=>c.type==="pyramidal"));
  assert.ok(n.neurons.some(c=>c.type==="relay"));
  assert.ok(n.neurons.some(c=>c.type==="motor"));
  assert.ok(n.neurons.some(c=>c.myelinated));
  assert.ok(n.neurons.some(c=>!c.myelinated));
  assert.ok(n.synapses.some(s=>s.conductionDelay===.0015));
  assert.ok(n.synapses.some(s=>s.conductionDelay===.006));
});

test("glutamate and GABA synapses release and clear transmitter",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<300;i++)n.step(.01,{eat:1,play:.8,rest:.5,explore:.9},.2);
  const s=n.snapshot().synapticTransmission;
  assert.ok(s.glutamate>0&&s.GABA>0);
  assert.ok(s.totalReleased>0);
  assert.ok(s.totalReuptaken>0);
  assert.ok(s.meanVesiclePool>=0&&s.meanVesiclePool<=1);
});

test("delayed synaptic events remain bounded and synaptic weights stay stable",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<500;i++)n.step(.01,{eat:.9,play:.9,rest:.6,explore:.9},1);
  assert.ok(n.snapshot().synapticTransmission.queuedEvents<5000);
  for(const syn of n.synapses)assert.ok(Number.isFinite(syn.weight)&&syn.weight>=0&&syn.weight<=.4);
  assert.ok(Number.isFinite(n.snapshot().meanSynapticWeight));
});


test("AMPA NMDA and GABA receptor proxies expose distinct kinetics",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<240;i++)n.step(.01,{eat:1,play:.9,rest:.7,explore:.8},0);
  assert.ok(n.synapses.some(s=>s.receptor==="AMPA_NMDA"));
  assert.ok(n.synapses.some(s=>s.receptor==="GABA_A"));
  assert.ok(n.synapses.every(s=>Object.values(s.receptorState).every(Number.isFinite)));
  assert.ok(nmdaVoltageBlock(-30)>nmdaVoltageBlock(-80));
  assert.ok(nmdaVoltageBlock(-30)<=1&&nmdaVoltageBlock(-80)>0);
});

test("STDP supports both potentiation and depression by spike order",()=>{
  const make=()=>({weight:.2,preTrace:0,postTrace:0,calciumTrace:0,eligibility:0});
  const ltp=make();
  applySynapticPlasticity(ltp,{preSpike:true,dt:.01});
  applySynapticPlasticity(ltp,{postSpike:true,dt:.01});
  assert.ok(ltp.weight>.2);
  const ltd=make();
  applySynapticPlasticity(ltd,{postSpike:true,dt:.01});
  applySynapticPlasticity(ltd,{preSpike:true,dt:.01});
  assert.ok(ltd.weight<.2);
});

test("reward-gated plasticity and receptor traces remain bounded and finite",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<600;i++)n.step(.01,{eat:.95,play:.8,rest:.6,explore:.9},i%2?1:-.4);
  for(const syn of n.synapses){
    assert.ok(Number.isFinite(syn.weight)&&syn.weight>=0&&syn.weight<=.4);
    for(const value of [...Object.values(syn.receptorState),syn.preTrace,syn.postTrace,syn.calciumTrace,syn.eligibility,syn.vesiclePool])
      assert.ok(Number.isFinite(value)&&value>=0);
  }
  const tx=n.snapshot().synapticTransmission;
  assert.ok(tx.meanCalciumTrace>=0&&tx.meanEligibility>=0);
});

test("short-term vesicle depletion recovers after stimulation stops",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  for(let i=0;i<160;i++)n.step(.01,{eat:1,play:1,rest:1,explore:1},0);
  const depleted=Math.min(...n.synapses.map(s=>s.vesiclePool));
  for(let i=0;i<500;i++)n.step(.01,{eat:0,play:0,rest:0,explore:0},0);
  const recovered=n.synapses.reduce((sum,s)=>sum+s.vesiclePool,0)/n.synapses.length;
  assert.ok(recovered>depleted);
  assert.ok(recovered<=1);
});

test("legacy brain step API remains intact with receptor and plasticity layer",()=>{
  const b=brain();
  const action=b.step(.05,{hunger:65,energy:40,curiosity:70,stress:10},{food:.7,toy:.3,novelty:.5});
  assert.ok(["eat","play","rest","explore"].includes(action));
  const snap=b.snapshot();
  assert.equal(snap.systems.neuronDynamics,true);
  assert.ok(snap.neuronalDynamics.synapticTransmission.receptors.NMDA>0);
});

test("directed long-range neural pathways connect functional populations",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  const snap=n.snapshot();
  assert.equal(CAT_NEURAL_PATHWAYS.length,12);
  assert.equal(snap.pathways.length,12);
  for(const pathway of snap.pathways){
    assert.ok(n.synapses.some(s=>s.pathway===pathway.id&&n.neurons[s.source].group===pathway.from&&n.neurons[s.target].group===pathway.to));
  }
  for(let i=0;i<320;i++)n.step(.01,{eat:1,play:1,rest:.8,explore:1},.1);
  assert.ok(n.snapshot().pathways.some(p=>p.events>0));
  assert.ok(n.snapshot().pathways.every(p=>Number.isFinite(p.meanWeight)&&p.meanWeight>=0));
});

test("visual auditory touch smell and balance signals route to neural populations",()=>{
  const n=new CatBiophysicalNeuronNetwork();
  const quiet=n.step(.02,{});
  const active=n.step(.02,{sensory:{visual:1,sound:1,touch:1,smell:1,balance:1}});
  for(const group of ["eat","play","rest","explore"])assert.ok(active.groups[group].drive>=quiet.groups[group].drive);
  assert.ok(active.groups.eat.drive>0&&active.groups.play.drive>0&&active.groups.explore.drive>0);
});

test("integrated brain forwards filtered sensory activity into the neuron network",()=>{
  const b=brain();
  b.step(.08,{hunger:30,energy:70,curiosity:60,stress:5},{food:.2,toy:.1,novelty:.2},{visual:1,sound:1,touch:.8,smell:.6,balance:.5});
  const snap=b.snapshot();
  assert.ok(snap.neuronalDynamics.pathways.length===12);
  assert.ok(snap.sensory.channels.visual>0||snap.sensory.channels.auditory>0);
});


test("network integration tracks EEG-like bands and regional phase coherence",()=>{
  const n=new CatBiophysicalNeuronNetwork(),integration=new CatNetworkIntegration();
  let state;
  for(let i=0;i<400;i++){
    const neural=n.step(.01,{eat:.3,play:.8,rest:.4,explore:.9,sensory:{visual:.8,sound:.4,touch:.3}},.1);
    state=integration.step({dt:.01,neuronal:neural,sensory:{visual:.8,auditory:.4,touch:.3,smell:.2,balance:.5},action:"explore",actionDrive:{explore:.8,play:.6},sleep:{pressure:.2},motor:{speed:.4},novelty:.7});
  }
  assert.deepEqual(Object.keys(state.bandPower).sort(),["alpha","beta","delta","gamma","theta"]);
  for(const value of Object.values(state.bandPower))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  for(const value of Object.values(state.coherence))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  assert.ok(state.last.dominantBand);
});

test("attention prediction homeostasis and sensorimotor loop stay bounded",()=>{
  const integration=new CatNetworkIntegration();
  const state=integration.step({dt:.02,neuronal:{groups:{eat:{meanRate:4},play:{meanRate:5},rest:{meanRate:3},explore:{meanRate:6}},spikesThisStep:8,totalNeurons:96},sensory:{visual:.9,auditory:.2,touch:.4,smell:.1,balance:.3},action:"play",actionDrive:{play:.8},sleep:{pressure:.3},motor:{speed:.7},stress:.2,reward:.5,novelty:.6});
  assert.equal(state.attention.focus,"visual");
  assert.ok(state.attention.strength>=0&&state.attention.strength<=1);
  assert.ok(state.prediction.error>=0&&state.prediction.error<=1);
  assert.ok(state.homeostatic.excitability>=.75&&state.homeostatic.excitability<=1.25);
  assert.ok(state.sensorimotor.closedLoop>=0&&state.sensorimotor.closedLoop<=1);
});

test("full cognitive brain exposes integrated network state without changing legacy API",()=>{
  const b=brain();
  for(let i=0;i<80;i++)b.step(.025,{hunger:55,energy:65,curiosity:70,stress:12},{food:.3,toy:.7,novelty:.8,balance:.6},{visual:.9,sound:.4,touch:.5,smell:.2,balance:.7});
  const snap=b.snapshot();
  assert.ok(["eat","play","rest","explore"].includes(snap.action));
  assert.equal(snap.systems.networkIntegration,true);
  assert.ok(snap.networkIntegration.bandPower.gamma>=0);
  assert.ok(snap.networkIntegration.attention.focus);
  assert.ok(snap.networkIntegration.sensorimotor.closedLoop>=0);
});


test("coupled neural oscillators expose finite phase locking and state-dependent frequencies",()=>{
  const coupled=new CatNetworkIntegration({couplingStrength:.8});
  const uncoupled=new CatNetworkIntegration({couplingStrength:0});
  let a,b;
  for(let i=0;i<1200;i++){
    const input={dt:1/120,action:"explore",actionDrive:{eat:.2,play:.6,rest:.1,explore:.8},sensory:{visual:.7,auditory:.2},sleep:{pressure:.1},novelty:.8};
    a=coupled.step(input);b=uncoupled.step(input);
  }
  assert.notDeepEqual(a.phase,b.phase);
  assert.ok(a.coherence.phaseLocking>=0&&a.coherence.phaseLocking<=1);
  assert.ok(a.coherence.rateSynchrony>=0&&a.coherence.rateSynchrony<=1);
  assert.ok(a.phaseFrequencyHz.play>a.phaseFrequencyHz.rest);
  for(const phase of Object.values(a.phase))assert.ok(Number.isFinite(phase)&&phase>=0&&phase<2*Math.PI);
});

test("ethogram-aligned feeding play rest and exploration regression scenarios pass",()=>{
  const result=runCatBehaviorValidation(CognitiveCatBrain);
  assert.equal(result.total,4);
  assert.equal(result.passed,4,JSON.stringify(result.results));
  assert.ok(result.results.every(row=>row.margin>=0));
});

test("integrated brain remains bounded through prolonged changing sensory and need inputs",()=>{
  const b=brain();
  for(let i=0;i<2400;i++){
    const phase=i%600;
    const state=phase<150?{hunger:95,energy:80,curiosity:25,stress:5}:phase<300?{hunger:5,energy:95,curiosity:95,stress:5}:phase<450?{hunger:5,energy:8,curiosity:10,stress:8}:{hunger:10,energy:70,curiosity:65,stress:35};
    const near=phase<150?{food:.95,smell:.8}:phase<300?{toy:.9,novelty:.8,safe:.9}:phase<450?{rest:.95,safe:.8}:{novelty:.6,threat:.5,safe:.3};
    b.step(1/60,state,near,{visual:phase<300?.8:.15,sound:.2,touch:.15,smell:phase<150?.8:.1,balance:.7});
  }
  const snap=b.snapshot();
  for(const value of Object.values(snap.activity))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  for(const value of Object.values(snap.networkIntegration.bandPower))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  for(const value of Object.values(snap.networkIntegration.phase))assert.ok(Number.isFinite(value)&&value>=0&&value<2*Math.PI);
  for(const value of Object.values(snap.networkIntegration.coherence))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  assert.ok(snap.networkIntegration.homeostatic.excitability>=.75&&snap.networkIntegration.homeostatic.excitability<=1.25);
});


test("empirical observation dataset rejects missing provenance and invalid labels",()=>{
  const invalid=validateCatObservationDataset({species:"Felis catus",records:[{id:"x",observedAction:"sleep"}]});
  assert.equal(invalid.valid,false);
  assert.ok(invalid.errors.some(x=>x.includes("sourceTitle")));
  assert.ok(invalid.errors.some(x=>x.includes("observedAction")));
});

test("empirical validation computes confusion matrix and agreement metrics from supplied annotations",()=>{
  const dataset={
    species:"Felis catus",sourceTitle:"Test fixture only — not animal observations",
    sourceUrl:"https://example.org/test-fixture",license:"CC0 test fixture",
    observationMethod:"hand-authored unit-test fixture",observer:"automated test",
    records:[
      {id:"a",observedAction:"eat",state:{hunger:100,energy:80,curiosity:20,stress:5},near:{food:1,toy:0,rest:.1,novelty:.05},stimuli:{visual:.7,smell:.9}},
      {id:"b",observedAction:"play",state:{hunger:5,energy:95,curiosity:100,stress:5},near:{food:0,toy:1,rest:0,novelty:.8},stimuli:{visual:.9,touch:.3}},
      {id:"c",observedAction:"rest",state:{hunger:5,energy:5,curiosity:10,stress:10},near:{food:0,toy:0,rest:1,novelty:0},stimuli:{visual:.05,sound:.02}},
      {id:"d",observedAction:"explore",state:{hunger:5,energy:95,curiosity:100,stress:0},near:{food:0,toy:0,rest:0,novelty:1,safe:1,mapConfidence:.7},stimuli:{visual:.8,smell:.5}}
    ]
  };
  assert.equal(validateCatObservationDataset(dataset).valid,true);
  const result=evaluateCatObservationDataset(CognitiveCatBrain,dataset);
  assert.equal(result.metrics.n,4);
  assert.equal(result.metrics.accuracy,1);
  assert.equal(result.metrics.macroF1,1);
  assert.equal(result.metrics.cohenKappa,1);
  assert.equal(result.metrics.confusionMatrix.eat.eat,1);
  assert.equal(CAT_OBSERVATION_DATASET_SCHEMA.schemaVersion,"1.0");
  assert.ok(result.scope.includes("supplied annotated sample"));
});

test("empirical validation refuses out-of-range sensory values and empty records",()=>{
  const base={species:"Felis catus",sourceTitle:"fixture",sourceUrl:"https://example.org",license:"CC0",observationMethod:"test",observer:"test",records:[]};
  assert.equal(validateCatObservationDataset(base).valid,false);
  base.records=[{id:"a",observedAction:"play",state:{hunger:101},near:{},stimuli:{visual:2}}];
  const validation=validateCatObservationDataset(base);
  assert.equal(validation.valid,false);
  assert.ok(validation.errors.some(x=>x.includes("hunger")));
  assert.ok(validation.errors.some(x=>x.includes("visual")));
});


test("Cat Royale action adapter maps only defensible labels and requires measured model inputs",()=>{
  const annotation={video_filename:"iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv",objects:{
    "1":{cat_identity:"Clover",action:"Eating",action_start_frame:10,action_end_frame:100},
    "2":{cat_identity:"Ghostbuster",action:"Staring",action_start_frame:0,action_end_frame:90},
    "3":{cat_identity:"Pumpkin",action:"Resting (sitting)",action_start_frame:5,action_end_frame:80}
  }};
  const adapted=adaptCrCdActionAnnotation(annotation,{
    "iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv#1":{state:{hunger:80,energy:60},near:{food:1},stimuli:{visual:.3}},
    "iPhone2_2023-03-20_09-57-57_clip_00-46-30_00-47-00_Bouncey_ball_run_part1of3.mkv#3":{state:{energy:20},near:{rest:1},stimuli:{visual:.1}}
  });
  assert.equal(adapted.records.length,2);
  assert.equal(adapted.records[0].observedAction,"eat");
  assert.equal(adapted.records[1].observedAction,"rest");
  assert.equal(adapted.excluded.length,1);
  assert.ok(adapted.excluded.some(x=>x.action==="Staring"));
  const missingFeatures=adaptCrCdActionAnnotation(annotation,{});
  assert.equal(missingFeatures.records.length,0);
  assert.ok(missingFeatures.excluded.some(x=>x.reason.includes("features")));
  assert.ok(missingFeatures.excluded.some(x=>x.reason.includes("mapping")));
});


test("browser video bridge feeds only measured visual motion into brain sensory input",()=>{
  let level=0,received=[];
  const brain={stimulate:(kind,value)=>received.push({kind,value})};
  const pixels=()=>{const data=new Uint8ClampedArray(8*8*4);for(let i=0;i<64;i++){data[i*4]=level;data[i*4+1]=level;data[i*4+2]=level;data[i*4+3]=255;}return {data};};
  const context={drawImage:()=>{},getImageData:()=>pixels()};
  const canvas={width:0,height:0,getContext:()=>context};
  const bridge=new CatVideoSensorBridge(brain,{canvas,maxWidth:64});
  const video={videoWidth:8,videoHeight:8,readyState:2};
  const first=bridge.sample(video);
  level=120;
  const second=bridge.sample(video);
  assert.equal(first.visual,0);
  assert.ok(second.visual>0);
  assert.equal(received.length,2);
  assert.ok(received.every(x=>x.kind==="visual"&&x.value>=0&&x.value<=1));
  bridge.reset();
  assert.equal(bridge.samples,0);
  assert.equal(bridge.sample({videoWidth:0,videoHeight:0,readyState:0}).available,false);
});

test("virtual neuron counts use ceiling and match allocated aggregate units",()=>{
  assert.equal(getVirtualNeuronCount("hippocampus"),9);
  assert.equal(getVirtualNeuronCount("cerebral_cortex"),242);
  assert.equal(getVirtualNeuronCount("cerebellum"),943);
  assert.equal(getVirtualNeuronCount("rest_of_brain"),23);
  assert.equal(getVirtualNeuronCount("olfactory_bulb"),null);
  const b=brain();
  for(const [region,units] of Object.entries(b.anatomicalPopulations)){
    assert.equal(b.virtualNeuronCounts[region],units.length);
    assert.equal(units.reduce((sum,unit)=>sum+unit.representedNeurons,0),CAT_NEURON_ATLAS.regions[region].neurons);
  }
});


test("held-out observation split rejects shared cats and recording sessions",()=>{
  const train=[{id:"tr-1",catIdentity:"cat-A",sessionId:"session-1"}];
  const testRows=[{id:"te-1",catIdentity:"cat-A",sessionId:"session-2"}];
  const sameCat=validateCatObservationSplit(train,testRows);
  assert.equal(sameCat.valid,false);
  assert.ok(sameCat.errors.some(error=>error.includes("cat identities")));
  const sameSession=validateCatObservationSplit(
    [{id:"tr-2",catIdentity:"cat-B",sessionId:"session-shared"}],
    [{id:"te-2",catIdentity:"cat-C",sessionId:"session-shared"}]
  );
  assert.equal(sameSession.valid,false);
  assert.ok(sameSession.errors.some(error=>error.includes("recording sessions")));
});

test("held-out observation split accepts fully disjoint cat and session groups",()=>{
  const result=validateCatObservationSplit(
    [{id:"tr-1",catIdentity:"cat-A",sessionId:"session-A1"},{id:"tr-2",catIdentity:"cat-B",sessionId:"session-B1"}],
    [{id:"te-1",catIdentity:"cat-C",sessionId:"session-C1"}]
  );
  assert.equal(result.valid,true);
  assert.equal(result.trainCatCount,2);
  assert.equal(result.testCatCount,1);
  assert.equal(result.trainSessionCount,2);
  assert.equal(result.testSessionCount,1);
});

test("held-out observation split requires non-empty grouping metadata and unique record IDs",()=>{
  const missing=validateCatObservationSplit([{id:"x"}],[{id:"y",catIdentity:"cat-Y",sessionId:"session-Y"}]);
  assert.equal(missing.valid,false);
  assert.ok(missing.errors.some(error=>error.includes("catIdentity")));
  assert.ok(missing.errors.some(error=>error.includes("sessionId")));
  const duplicate=validateCatObservationSplit(
    [{id:"same",catIdentity:"cat-A",sessionId:"session-A"}],
    [{id:"same",catIdentity:"cat-B",sessionId:"session-B"}]
  );
  assert.equal(duplicate.valid,false);
  assert.ok(duplicate.errors.some(error=>error.includes("record IDs appear in both splits")));
});


test("predictive outcome learning starts without invented confidence",()=>{
  const system=new CatPredictiveLearningSystem();
  const result=system.predict("play",{targetType:"toy",distance:.2,novelty:.8});
  assert.equal(result.prediction,0);assert.equal(result.confidence,0);
});

test("successful outcome raises the matching action-context prediction",()=>{
  const system=new CatPredictiveLearningSystem(),context={targetType:"toy",distance:.2,novelty:.8};
  system.observe("play",1,context);const result=system.predict("play",context);
  assert.ok(result.prediction>0);assert.ok(result.confidence>0);
});

test("predictive outcomes remain separated by context",()=>{
  const system=new CatPredictiveLearningSystem();
  system.observe("play",1,{targetType:"toy",distance:.2});
  assert.equal(system.predict("play",{targetType:"food",distance:.9}).prediction,0);
});

test("predictive memory is capped at 64 records",()=>{
  const system=new CatPredictiveLearningSystem();
  for(let i=0;i<90;i++)system.observe("explore",i%2?1:-1,{targetType:"item-"+i,distance:.2,novelty:i/90});
  assert.equal(system.snapshot().recordCount,64);
});

test("predictive memory survives export and restore",()=>{
  const system=new CatPredictiveLearningSystem();system.observe("eat",.8,{targetType:"food",distance:.1});
  const restored=new CatPredictiveLearningSystem(system.exportState());
  assert.ok(restored.predict("eat",{targetType:"food",distance:.1}).prediction>0);
});

test("invalid predictive actions do not create records",()=>{
  const system=new CatPredictiveLearningSystem();system.observe("invalid",1,{});
  assert.equal(system.snapshot().recordCount,0);
});


test("learned outcome gently adjusts locomotion speed within a narrow bound",()=>{
  const baseline=new CatMotorSystem().update("play",{energy:1,balance:1},.1);
  const learned=new CatMotorSystem().update("play",{energy:1,balance:1,outcomePrediction:1,predictionConfidence:1},.1);
  assert.ok(learned.speed>baseline.speed);
  assert.ok(learned.speed<=baseline.speed*1.13);
  assert.equal(learned.learnedOutcome.prediction,1);
  assert.equal(learned.learnedOutcome.confidence,1);
});

test("safety reflexes take priority over positive learned outcomes",()=>{
  const state=new CatMotorSystem().update("play",{energy:1,balance:1,obstacle:1,outcomePrediction:1,predictionConfidence:1},.1);
  assert.equal(state.reflex,"avoid-obstacle");
  assert.ok(state.speed<=.12);
});

test("motor output preserves bounded target confidence",()=>{
  const state=new CatMotorSystem().update("explore",{energy:1,balance:1,targetX:.8,targetZ:-.4,targetConfidence:1},.1);
  assert.equal(state.target.x,.8);
  assert.equal(state.target.z,-.4);
  assert.equal(state.targetConfidence,1);
});


test("brain reward feedback updates the matching predictive action context",()=>{
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
  const b=new BrowserCognitiveCatBrain();
  b.step(.016,{hunger:5,energy:90,curiosity:85,stress:0},{toy:1,novelty:.8,visualDetections:[{id:"toy-1",type:"toy",confidence:.95,x:.7,y:.45,width:.1,height:.1,distance:.25}]});
  const action=b.lastAction;
  const context=b.lastPredictiveContexts[action];
  b.learn(action,1);
  const prediction=b.predictiveLearningSystem.predict(action,context);
  assert.ok(prediction.prediction>0);
  assert.ok(prediction.confidence>0);
  assert.equal(b.snapshot().predictiveLearning.recordCount,1);
});

test("brain persists predictive outcome records and restores them on startup",()=>{
  let stored=null;
  globalThis.localStorage={getItem:()=>stored,setItem:(key,value)=>{if(key==="digicat-original-brain")stored=value;}};
  const first=new BrowserCognitiveCatBrain();
  first.step(.016,{hunger:5,energy:90,curiosity:85,stress:0},{toy:1,novelty:.8});
  const action=first.lastAction,context=first.lastPredictiveContexts[action];
  first.learn(action,.9);
  const before=first.predictiveLearningSystem.predict(action,context).prediction;
  const restored=new BrowserCognitiveCatBrain();
  const after=restored.predictiveLearningSystem.predict(action,context).prediction;
  assert.ok(before>0);
  assert.equal(after,before);
  globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
});
