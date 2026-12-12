import { CAT_NEURON_ATLAS, getVirtualNeuronCount } from "./cat-neuron-atlas.js";
import { CAT_CELL_ATLAS } from "./cat-cell-atlas.js";
import { CAT_REGION_ATLAS } from "./cat-region-atlas.js";
import { CAT_ANATOMY_REFERENCE } from "./cat-anatomy-reference.js";
import { CATLAS_LABEL_ATLAS, getCatlasLabelByVoxelValue, findCatlasLabels } from "./catlas-label-atlas.js";
import { CatSynapseNetwork } from "./cat-synapse-network.js";
import { CatBiophysicalNeuronNetwork } from "./cat-biophysical-neurons.js";
import { CatNetworkIntegration } from "./cat-network-integration.js";
import { CatSensorySystem } from "./cat-sensory-system.js";
import { CatMultisensoryAttentionSystem } from "./cat-multisensory-attention-system.js";
import { CatObjectTrackingSystem } from "./cat-object-tracking-system.js";
import { CatVisualPerceptionSystem } from "./cat-visual-perception-system.js";
import { CatAuditoryPerceptionSystem } from "./cat-auditory-perception-system.js";
import { CatOlfactoryPerceptionSystem } from "./cat-olfactory-perception-system.js";
import { CatScentMemorySystem } from "./cat-scent-memory-system.js";
import { CatSomatosensorySystem } from "./cat-somatosensory-system.js";
import { CatProprioceptionSystem } from "./cat-proprioception-system.js";
import { CatVestibularSystem } from "./cat-vestibular-system.js";
import { CatAutonomicSystem } from "./cat-autonomic-system.js";
import { CatEndocrineSystem } from "./cat-endocrine-system.js";
import { CatImmuneSystem } from "./cat-immune-system.js";
import { CatThermoregulationSystem } from "./cat-thermoregulation-system.js";
import { CatFluidBalanceSystem } from "./cat-fluid-balance-system.js";
import { CatMemorySystem } from "./cat-memory-system.js";
import { CatEmotionNeedsSystem } from "./cat-emotion-needs-system.js";
import { CatMotorSystem } from "./cat-motor-system.js";
import { CatSleepSystem } from "./cat-sleep-system.js";
import { CatHomeostasisSystem } from "./cat-homeostasis-system.js";
import { CatInstinctSystems } from "./cat-instinct-systems.js";
import { CatCognitionSystems } from "./cat-cognition-systems.js";
import { CatWorldLearningSystems } from "./cat-world-learning-systems.js";
import { CatLifeExperienceSystems } from "./cat-life-experience-systems.js";
import { CatPredictiveLearningSystem } from "./cat-predictive-learning-system.js";
// DIGI-CAT Original Brain v1 — deliberately small baseline.
// A lightweight needs-and-reward model, not a biological brain simulation.
export const REGION_LABELS = {
  visual_cortex:"Görsel algı", auditory_cortex:"Ses algısı",
  somatosensory_cortex:"Dokunma algısı", olfactory_bulb:"Koku algısı",
  hippocampus:"Basit hafıza", amygdala:"Duygusal önem",
  hypothalamus:"İhtiyaçlar", prefrontal_cortex:"Karar hazırlığı",
  basal_ganglia:"Davranış seçimi", motor_cortex:"Hareket kararı",
  brainstem:"Temel tepkiler", sleep_system:"Dinlenme",
  thalamus:"Duyusal aktarım", cerebellum:"Hareket koordinasyonu", gustatory_cortex:"Tat algısı"
};
const ACTIONS=["eat","play","rest","explore"];
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));

export class CognitiveCatBrain {
  constructor(){
    this.weights={eat:{hunger:1.25,food:.9},play:{curiosity:.65,lowEnergy:-.45,toy:1.1},
      rest:{lowEnergy:1.2,stress:.35,rest:.8,melatoninLike:.22},explore:{curiosity:.7,novelty:.55,orexinLike:.12,adrenalineLike:.08}};
    this.values={eat:0,play:0,rest:0,explore:0};
    // Compatibility layer for the 3D lab: compact, deterministic neuron groups.
    this.populations=Object.fromEntries(ACTIONS.map(a=>[a,Array.from({length:24},(_,i)=>({v:0,refrac:0,spikes:0,phase:i*.19}))]));
    this.activity={eat:0,play:0,rest:0,explore:0};
    this.rates={eat:0,play:0,rest:0,explore:0};
    this.spikes={eat:0,play:0,rest:0,explore:0};
    this.regions=Object.fromEntries(Object.keys(REGION_LABELS).map(k=>[k,0]));
    this.neuronAtlas=CAT_NEURON_ATLAS;
    this.cellAtlas=CAT_CELL_ATLAS;
    this.regionAtlas=CAT_REGION_ATLAS;
    this.anatomyReference=CAT_ANATOMY_REFERENCE;
    this.catlasLabels=CATLAS_LABEL_ATLAS;
    this.sensorySystem=new CatSensorySystem();
    this.multisensoryAttentionSystem=new CatMultisensoryAttentionSystem();
    this.multisensoryAttentionState=this.multisensoryAttentionSystem.snapshot();
    this.objectTrackingSystem=new CatObjectTrackingSystem();
    this.objectTrackingState=this.objectTrackingSystem.snapshot();
    this.visualPerceptionSystem=new CatVisualPerceptionSystem();
    this.visualPerceptionState=this.visualPerceptionSystem.snapshot();
    this.auditoryPerceptionSystem=new CatAuditoryPerceptionSystem();
    this.auditoryPerceptionState=this.auditoryPerceptionSystem.snapshot();
    this.olfactoryPerceptionSystem=new CatOlfactoryPerceptionSystem();
    this.olfactoryPerceptionState=this.olfactoryPerceptionSystem.snapshot();
    this.scentMemorySystem=new CatScentMemorySystem();
    this.scentMemoryState=this.scentMemorySystem.snapshot();this.scentDecisionState=this.scentMemorySystem.decisionCues();
    this.somatosensorySystem=new CatSomatosensorySystem();
    this.somatosensoryState=this.somatosensorySystem.snapshot();
    this.proprioceptionSystem=new CatProprioceptionSystem();
    this.proprioceptionState=this.proprioceptionSystem.snapshot();
    this.vestibularSystem=new CatVestibularSystem();
    this.vestibularState=this.vestibularSystem.snapshot();
    this.autonomicSystem=new CatAutonomicSystem();
    this.autonomicState=this.autonomicSystem.snapshot();
    this.endocrineSystem=new CatEndocrineSystem();
    this.endocrineState=this.endocrineSystem.snapshot();
    this.immuneSystem=new CatImmuneSystem();
    this.immuneState=this.immuneSystem.snapshot();
    this.thermoregulationSystem=new CatThermoregulationSystem();
    this.thermoregulationState=this.thermoregulationSystem.snapshot();
    this.fluidBalanceSystem=new CatFluidBalanceSystem();
    this.fluidBalanceState=this.fluidBalanceSystem.snapshot();
    this.sensoryActivity=this.sensorySystem.snapshot().channels;
    this.synapseNetwork=new CatSynapseNetwork();
    this.neuronDynamics=new CatBiophysicalNeuronNetwork();
    this.networkIntegration=new CatNetworkIntegration();
    this.networkIntegrationState=this.networkIntegration.snapshot();
    this.synapseActivity=this.synapseNetwork.snapshot().activity;
    this.virtualNeuronCounts=Object.fromEntries(Object.keys(CAT_NEURON_ATLAS.regions).map(region=>[region,getVirtualNeuronCount(region)]));
    // A virtual unit represents up to one million biological neurons.
    // The final unit in each region may represent a smaller remainder.
    this.anatomicalPopulations=Object.fromEntries(Object.entries(CAT_NEURON_ATLAS.regions)
      .filter(([,data])=>Number.isFinite(data.neurons))
      .map(([region,data])=>[region,Array.from({length:Math.ceil(data.neurons/CAT_NEURON_ATLAS.scale.neuronsPerVirtualUnit)},(_,i)=>({
        representedNeurons:Math.min(CAT_NEURON_ATLAS.scale.neuronsPerVirtualUnit,data.neurons-i*CAT_NEURON_ATLAS.scale.neuronsPerVirtualUnit),
        activation:0,spikes:0
      }))]));
    this.lastAction="explore";this.lastReward=0;this.lastPredictionError=0;this.lastScores={eat:0,play:0,rest:0,explore:0};this.lastConfidence=0;
    this.lastFeatures={};this.featuresByAction={};this.memorySystem=new CatMemorySystem();this.memories=this.memorySystem.episodes;this.emotionNeeds=new CatEmotionNeedsSystem();this.emotionState=this.emotionNeeds.snapshot();this.motorSystem=new CatMotorSystem();this.motorState=this.motorSystem.snapshot();this.sleepSystem=new CatSleepSystem();this.sleepState=this.sleepSystem.snapshot();this.homeostasisSystem=new CatHomeostasisSystem();this.homeostasisState=this.homeostasisSystem.snapshot();this.instinctSystem=new CatInstinctSystems();this.instinctState=this.instinctSystem.snapshot();this.cognitionSystem=new CatCognitionSystems();this.cognitionState=this.cognitionSystem.snapshot();this.worldLearningSystem=new CatWorldLearningSystems();this.worldLearningState=this.worldLearningSystem.snapshot();this.lifeExperienceSystem=new CatLifeExperienceSystems();this.lifeExperienceState=this.lifeExperienceSystem.snapshot();this.predictiveLearningSystem=new CatPredictiveLearningSystem();this.predictiveLearningState=this.predictiveLearningSystem.snapshot();this.lastPredictiveContexts={};this.stimuli={visual:0,sound:0,touch:0,smell:0,balance:0};
    this.homeostasis={thirst:0,sleepPressure:0};this.t=0;
    try{const saved=JSON.parse(localStorage.getItem("digicat-original-brain")||"null");
      if(saved?.version===1){this.lifeExperienceSystem=new CatLifeExperienceSystems(saved.lifeExperience||{});this.scentMemorySystem=new CatScentMemorySystem(saved.scentMemory||{});this.scentMemoryState=this.scentMemorySystem.snapshot();this.lifeExperienceState=this.lifeExperienceSystem.snapshot();for(const a of ACTIONS){this.values[a]=clamp(saved.values?.[a],-1,1);
        for(const k of Object.keys(this.weights[a]))if(Number.isFinite(saved.weights?.[a]?.[k]))this.weights[a][k]=clamp(saved.weights[a][k],-1,2);}
        this.memories=Array.isArray(saved.memories)?saved.memories.slice(-80):[];this.memorySystem.episodes=this.memories;
        if(saved.habits&&typeof saved.habits==="object")for(const a of ACTIONS)this.memorySystem.habits[a]=clamp(saved.habits[a]);
        this.predictiveLearningSystem=new CatPredictiveLearningSystem(saved.predictiveLearning||{});this.predictiveLearningState=this.predictiveLearningSystem.snapshot();}
    }catch(_){}
  }
  step(dt,state,near={},stimuli={}){
    const delta=clamp(dt,0,.1);this.t+=delta;
    this.homeostasis.thirst=clamp(this.homeostasis.thirst+.00022*delta);
    this.homeostasis.sleepPressure=clamp(this.homeostasis.sleepPressure+.00013*delta);
    if(this.lastAction==="rest")this.homeostasis.sleepPressure=clamp(this.homeostasis.sleepPressure-.00048*delta);
    this.homeostasisState=this.homeostasisSystem.update({thirst:this.homeostasis.thirst,fatigue:this.homeostasis.sleepPressure,stress:clamp((state.stress||0)/100),fear:this.emotionState.fear,activity:Math.max(...Object.values(this.activity)),resting:this.lastAction==="rest",drinking:near.drinking===true,eating:near.eating===true},delta);
    this.emotionState=this.emotionNeeds.update({
      hunger:clamp((state.hunger||0)/100),energy:clamp((state.energy||0)/100),
      novelty:clamp(near.novelty??.12),threat:clamp(near.threat),
      safe:clamp(near.safe??.65),thirst:this.homeostasis.thirst,
      externalStress:clamp((state.stress||0)/100),playNeed:clamp(near.playNeed??.25),
      socialNeed:clamp(near.socialNeed??.2),blockedGoal:clamp(near.blockedGoal)
    },delta);
    const f={hunger:this.emotionState.hunger,lowEnergy:1-this.emotionState.energy,
      curiosity:this.emotionState.curiosity,stress:this.emotionState.stress,
      fear:this.emotionState.fear,comfort:this.emotionState.comfort,
      safety:this.emotionState.safety,frustration:this.emotionState.frustration,
      playNeed:this.emotionState.playNeed,socialNeed:this.emotionState.socialNeed,
      food:clamp(near.food),toy:clamp(near.toy),rest:clamp(near.rest),
      novelty:clamp(near.novelty??.12),thirst:this.homeostasis.thirst,
      sleepPressure:this.homeostasis.sleepPressure,hydration:this.homeostasisState.hydration,energyReserve:this.homeostasisState.energyReserve,circadian:this.homeostasisState.circadian,bodyTemperature:this.homeostasisState.bodyTemperature,melatoninLike:this.homeostasisState.melatoninLike,orexinLike:this.homeostasisState.orexinLike,adrenalineLike:this.homeostasisState.adrenalineLike,cortisolLike:this.homeostasisState.cortisolLike};
    this.lastFeatures=f;
    this.instinctState=this.instinctSystem.update({
      hunting:{target:near.prey??near.huntingTarget??0,stalk:near.stalk,chase:near.chase,pounce:near.pounce,capture:near.capture,moving:near.preyMoving??.5},
      whiskers:{proximity:near.proximity??near.whiskerProximity??0,clearance:near.clearance},
      auditory:{intensity:Math.max(stimuli.sound||0,this.stimuli.sound),direction:near.soundDirection,familiarity:near.familiarSound??0},
      grooming:{need:near.groomingNeed??0,active:near.grooming??0},
      social:{owner:near.ownerRecognized??0,familiar:near.familiarRecognized??0,bond:near.socialBond??0,separation:near.separation??0},
      communication:near.communication||{},
      scent:{novelty:near.scentNovelty??stimuli.smell??0,familiarity:near.familiarScent??0,food:near.foodScent??0,trail:near.scentTrail??0},
      spatial:{mapConfidence:near.mapConfidence??0,distance:near.targetDistance??0,jumpReadiness:near.jumpReadiness??0,routeMemory:near.routeMemory??0},
      territory:{familiarity:near.territoryFamiliarity??0,markingNeed:near.markingNeed??0,scratchNeed:near.scratchNeed??0,intrusion:near.territoryIntrusion??0},
      threatPain:{pain:near.pain??0,threat:near.threat??0}
    },delta);
    this.cognitionState=this.cognitionSystem.update({
      bodyAwareness:near.bodyAwareness??Math.max(this.motorState.speed||0,near.balance??0),
      problemSolving:near.problemSolving??Math.max(near.blockedGoal??0,near.obstacle??0),
      attention:{toy:near.toy??0,food:near.food??0,owner:near.ownerRecognized??0,novelty:Math.max(near.novelty??0,this.multisensoryAttentionState.novelty),visual:this.multisensoryAttentionState.channels.visual,auditory:this.multisensoryAttentionState.channels.auditory,olfactory:this.multisensoryAttentionState.channels.olfactory},
      longTermMemory:Math.min(1,this.memories.length/40),
      curiosity:f.curiosity,
      humanGesture:near.humanGesture??near.ownerRecognized??0,
      preference:near.preference??Math.max(0,...Object.values(this.values).map(v=>(v+1)/2)),
      expectation:near.expectation??Math.abs(this.lastPredictionError),
      socialLearning:near.socialObservation??0,
      impulseControl:near.impulseControl??(1-Math.max(f.stress,f.fear)*.55)
    },delta);
    this.visualPerceptionState=this.visualPerceptionSystem.update(near.visualDetections??stimuli.visualDetections??[],delta);
    this.objectTrackingState=this.objectTrackingSystem.update(this.visualPerceptionState.objects,delta);
    this.auditoryPerceptionState=this.auditoryPerceptionSystem.update(near.audioEvents??stimuli.audioEvents??[],delta);
    this.olfactoryPerceptionState=this.olfactoryPerceptionSystem.update(near.odorSamples??stimuli.odorSamples??[],delta);
    const odorSamples=near.odorSamples??stimuli.odorSamples??[];
    this.scentMemoryState=this.scentMemorySystem.update(odorSamples,delta);
    this.scentDecisionState=this.scentMemorySystem.decisionCues(odorSamples);
    this.somatosensoryState=this.somatosensorySystem.update(near.touchEvents??stimuli.touchEvents??[],delta);
    this.proprioceptionState=this.proprioceptionSystem.update(near.jointPose??near.bodyPose??stimuli.jointPose??stimuli.bodyPose??[],delta);
    this.vestibularState=this.vestibularSystem.update(near.vestibular??near.inertialData??stimuli.vestibular??stimuli.inertialData??{},delta);
    this.autonomicState=this.autonomicSystem.update({stress:this.emotionState.stress,fear:this.emotionState.fear,arousal:this.emotionState.arousal,activity:Math.max(...Object.values(this.activity)),energyReserve:this.homeostasisState.energyReserve,hydration:this.homeostasisState.hydration,safety:this.emotionState.safety,threat:near.threat,recovery:this.lastAction==="rest"?1:0,relax:near.relax??0},delta);
    this.endocrineState=this.endocrineSystem.update({stress:this.emotionState.stress,fear:this.emotionState.fear,sleepPressure:this.sleepState.sleepPressure??this.sleepState.pressure??0,sleepQuality:this.sleepState.sleepQuality??.5,energyReserve:this.homeostasisState.energyReserve,hydration:this.homeostasisState.hydration,appetite:this.emotionState.hunger??0,activity:Math.max(...Object.values(this.activity)),dayPhase:near.dayPhase??stimuli.dayPhase??.5,feeding:near.foodIntake??0},delta);
    this.immuneState=this.immuneSystem.update({challengeLevel:near.environmentalChallenge??near.challengeLevel??0,irritationCue:near.irritationCue??0,tissueStress:near.tissueStress??0,stress:this.emotionState.stress,rest:near.sleepQuality??(this.lastAction==="rest"?.8:0),energyReserve:this.homeostasisState.energyReserve,hydration:this.homeostasisState.hydration},delta);
    this.thermoregulationState=this.thermoregulationSystem.update({ambientTemperature:near.ambientTemperature??stimuli.ambientTemperature??.5,bodyTemperature:near.bodyTemperature??.5,activity:Math.max(...Object.values(this.activity)),humidity:near.humidity??.5,hydration:this.homeostasisState.hydration,coatInsulation:near.coatInsulation??.5,airflow:near.airflow??.5,metabolicHeat:this.endocrineState.metabolicSignal??0},delta);
    this.fluidBalanceState=this.fluidBalanceSystem.update({waterIntake:near.waterIntake??(near.drinking===true?.65:0),hydration:this.homeostasisState.hydration,activity:Math.max(...Object.values(this.activity)),heatLoad:this.thermoregulationState.heatLoad,humidity:near.humidity??.5,rest:this.lastAction==="rest"?.8:0,fluidLossCue:near.fluidLossCue},delta);
    this.multisensoryAttentionState=this.multisensoryAttentionSystem.update({visual:this.visualPerceptionState,auditory:this.auditoryPerceptionState,olfactory:this.olfactoryPerceptionState,touch:this.somatosensoryState,balance:this.vestibularState},delta);
    this.sensoryActivity=this.sensorySystem.step({
      visual:Math.max(f.food,f.toy,f.rest,f.novelty,stimuli.visual||0,this.stimuli.visual,this.visualPerceptionState.visualActivity),
      auditory:Math.max(stimuli.sound||0,this.stimuli.sound,this.auditoryPerceptionState.auditoryActivity),
      touch:Math.max(stimuli.touch||0,this.stimuli.touch,this.somatosensoryState.touchActivity),
      smell:Math.max(f.food*.7,stimuli.smell||0,this.stimuli.smell,this.olfactoryPerceptionState.olfactoryActivity),
      balance:Math.max(stimuli.balance||0,this.stimuli.balance,this.vestibularState.stabilizationCue),
      whiskers:Math.max(near.whiskerSignal??0,near.proximity??0,this.somatosensoryState.whiskerActivity),
      temperature:Math.max(near.temperatureSignal??0,stimuli.temperature??0,this.somatosensoryState.temperatureCue),
      taste:Math.max(near.tasteSignal??0,stimuli.taste??0),
      proprioception:Math.max(near.proprioception??0,near.bodyAwareness??0,this.proprioceptionState.bodyAwareness)
    },delta);
    this.regions.thalamus=this.multisensoryAttentionState.salience;
    this.regions.visual_cortex=Math.max(this.sensoryActivity.visual,this.visualPerceptionState.visualActivity);
    this.regions.auditory_cortex=Math.max(this.sensoryActivity.auditory,this.auditoryPerceptionState.auditoryActivity);
    this.regions.somatosensory_cortex=Math.max(this.sensoryActivity.touch,this.sensoryActivity.whiskers,this.sensoryActivity.temperature,this.somatosensoryState.touchActivity,this.somatosensoryState.whiskerActivity,this.somatosensoryState.protectiveAttention);
    this.regions.gustatory_cortex=this.sensoryActivity.taste;
    this.regions.olfactory_bulb=Math.max(this.sensoryActivity.smell,this.olfactoryPerceptionState.olfactoryActivity);
    this.regions.cerebellum=Math.max(this.sensoryActivity.balance,this.sensoryActivity.proprioception,this.proprioceptionState.movementSense,this.proprioceptionState.bodyAwareness,this.vestibularState.stabilizationCue,this.vestibularState.turnCue);
    this.regions.hypothalamus=Math.max(f.hunger,f.lowEnergy,f.thirst,f.sleepPressure);
    this.regions.amygdala=Math.max(f.stress,this.autonomicState.stressLoad);
    this.regions.hippocampus=this.memories.length?Math.min(1,this.memories.length/20):0;
    this.regions.prefrontal_cortex=Math.max(f.curiosity,this.multisensoryAttentionState.salience*.35);
    this.stimuli={visual:this.stimuli.visual*.6,sound:this.stimuli.sound*.6,touch:this.stimuli.touch*.6,smell:this.stimuli.smell*.6,balance:this.stimuli.balance*.6};
    this.synapseActivity=this.synapseNetwork.step(this.regions,delta);
    const networkBias={
      eat:this.synapseActivity.hypothalamus||0,
      play:this.synapseActivity.prefrontal_cortex||0,
      rest:Math.max(this.synapseActivity.hypothalamus||0,this.regions.sleep_system),
      explore:Math.max(this.synapseActivity.visual_cortex||0,this.synapseActivity.olfactory_bulb||0,this.synapseActivity.hippocampus||0)
    };
    const recalled=this.memorySystem.recall(f);
    const instincts=this.instinctState;
    const instinctBias={
      eat:instincts.scent.foodCue*.08,
      play:Math.max(instincts.hunting.target,instincts.social.ownerRecognition,instincts.spatial.jumpReadiness)*.10,
      rest:Math.max(instincts.threatPain.safeSeeking,instincts.grooming.need*.35)*.08,
      explore:Math.max(instincts.scent.novelty,instincts.sound.orienting,instincts.spatial.mapConfidence*.5)*.10
    };
    this.worldLearningState=this.worldLearningSystem.update({
      objectId:near.objectId??this.objectTrackingState.targetId??"play-target",objectVisible:near.objectVisible??(this.objectTrackingState.visible?this.objectTrackingState.confidence:0),
      objectDistance:near.objectDistance??(this.objectTrackingState.targetId?this.objectTrackingState.distance:(near.targetDistance??1)),action:this.lastAction,
      outcome:near.outcome??"none",similarTaskSuccess:near.similarTaskSuccess??0,
      x:near.positionX??0,z:near.positionZ??0,mapCue:near.mapConfidence??0,
      targetVelocity:near.targetVelocity??Math.hypot(this.objectTrackingState.velocityX,this.objectTrackingState.velocityY),socialResponse:near.socialResponse??0,
      senses:{visual:this.stimuli.visual,auditory:this.stimuli.sound,smell:this.stimuli.smell,touch:this.stimuli.touch},
      uncertainty:near.uncertainty??(1-Math.max(near.objectVisible??(this.objectTrackingState.visible?this.objectTrackingState.confidence:0),near.mapConfidence??0)),
      habitUse:this.memorySystem.habits[this.lastAction]??0,reward:this.lastReward,
      novelty:f.curiosity,threat:f.fear,play:f.playNeed
    },delta);
    this.lifeExperienceState=this.lifeExperienceSystem.update({
      hour:near.hour, timeScale:near.timeScale??1,
      event:near.lifeEvent??"",routineEvent:near.routineEvent??"",
      sleeping:near.sleeping??(this.lastAction==="rest"&&this.sleepState.stage!=="wake"),
      sleepDepth:near.sleepDepth??this.sleepState.pressure,
      objectId:near.manipulatedObject??near.objectId??"play-toy",
      manipulation:near.manipulation??false,manipulationSuccess:near.manipulationSuccess??0,
      communicationResponse:near.communicationResponse??near.socialResponse??0,
      safeExploration:near.safeExploration??near.mapConfidence??0,
      uncertainty:near.uncertainty??0,safe:near.safe??(f.fear<.25),
      stress:f.stress,scentCategoryCount:this.scentMemoryState.categoryCount,scentFamiliarity:this.scentMemoryState.recall?.familiarity??0,scentReward:this.scentMemoryState.recall?.lastReward??0,personId:near.personId??(near.ownerRecognized>0?"owner":"unknown"),
      personPresent:(near.ownerRecognized??0)>.1,personFamiliarity:near.ownerRecognized??0,
      personEvent:near.personEvent??"",action:this.lastAction,reward:this.lastReward
    },delta);
    const cognition=this.cognitionState;
    const cognitionBias={eat:cognition.attention*(cognition.focus==="food"?.035:0),play:cognition.attention*(cognition.focus==="toy"?.035:0)+cognition.curiosity*.025,rest:cognition.impulseControl*.02,explore:cognition.problemSolving*.025+cognition.curiosity*.025+this.worldLearningState.personality.curiosity*.012};
    const life=this.lifeExperienceState, routines=life.routines||{};
    const lifeBias={eat:Math.min(.025,(routines.eat?.count||0)*.002),play:Math.min(.02,(routines.play?.count||0)*.0015),rest:(life.dayPhase==="night"?.018:0)+Math.min(.02,(routines.rest?.count||0)*.0015),explore:(life.explorationStrategy||0)*.012};
    const predictiveContext={targetType:this.objectTrackingState.targetType,distance:this.objectTrackingState.distance,novelty:f.curiosity};
    const predictiveBias={};this.lastPredictiveContexts={};
    for(const a of ACTIONS){
      const prediction=this.predictiveLearningSystem.predict(a,predictiveContext);
      this.lastPredictiveContexts[a]={...predictiveContext};
      predictiveBias[a]=prediction.prediction*prediction.confidence*.035;
    }
    this.predictiveLearningState=this.predictiveLearningSystem.snapshot();
    const scores={};
    for(const a of ACTIONS){
      const association=Object.entries(f).reduce((sum,[k,v])=>sum+(this.weights[a][k]||0)*v,0);
      const recallBias=recalled?.action===a?recalled.similarity*.10:0;
      const multisensory=this.multisensoryAttentionState;
      const attentionBias=a==="explore"?multisensory.novelty*.025:0;
      const urgencyBias=a==="rest"?multisensory.urgency*.035:0;
      const scent=this.scentDecisionState;
      const scentBias=a==="eat"?scent.foodInterest*.09:a==="play"?scent.socialInterest*.035:a==="explore"?(scent.investigateCue*.055+scent.noveltyCue*.025):0;
      const scentCaution=scent.avoidanceCue*(a==="explore"?.16:a==="eat"?.08:a==="play"?.06:0);
      scores[a]=association+this.values[a]*.15+networkBias[a]*.12+this.memorySystem.habits[a]*.08+recallBias+instinctBias[a]+cognitionBias[a]+lifeBias[a]+scentBias-scentCaution+attentionBias+urgencyBias+predictiveBias[a];
    }
    this.lastScores={...scores};
    const best=ACTIONS.reduce((a,b)=>scores[b]>scores[a]?b:a,"explore");
    const sortedScores=Object.values(scores).sort((a,b)=>b-a);
    this.lastConfidence=clamp((sortedScores[0]-(sortedScores[1]??0))/(Math.abs(sortedScores[0])+1),0,1);
    // Convert action drives into conductance-based multi-compartment spiking activity.
    for(const a of ACTIONS){const rhythmPhase=this.networkIntegrationState.phase?.[a]??0;const excitability=this.networkIntegrationState.homeostatic?.excitability??1;const boundedGain=clamp(excitability*(1+.015*Math.sin(rhythmPhase)),.7,1.3);this.activity[a]=clamp((scores[a]+.25)/2.25*boundedGain+this.networkIntegrationState.actionBias[a]*.08);}
    const neuronalState=this.neuronDynamics.step(delta,{...this.activity,sensory:{...this.sensoryActivity,sound:this.sensoryActivity.auditory??this.sensoryActivity.sound??0}},this.lastReward);
    for(const a of ACTIONS){
      const dynamicCells=this.neuronDynamics.byGroup[a];
      for(let i=0;i<this.populations[a].length;i++){
        const source=dynamicCells[i],target=this.populations[a][i];
        target.v=clamp((source.soma+80)/100,0,1.5);
        target.refrac=source.refractory;
        target.spikes=source.spikes;
      }
      this.spikes[a]=neuronalState.groups[a].spikeCount;
      this.rates[a]=neuronalState.groups[a].meanRate;
    }
    this.lastAction=best;this.featuresByAction[best]={...f};this.memorySystem.record(best,f,this.t);this.memories=this.memorySystem.episodes;this.regions.basal_ganglia=clamp(scores[best]/2);
    const sleepUpdate=this.sleepSystem.update(best,this.emotionState.energy,delta);this.sleepState=this.sleepSystem.snapshot();
    if(sleepUpdate.consolidate){this.memorySystem.consolidate();this.scentMemoryState=this.scentMemorySystem.consolidate();this.memories=this.memorySystem.episodes;this.persistState();}
    const selectedPrediction=this.predictiveLearningSystem.predict(best,predictiveContext);
    const trackedTarget=this.objectTrackingState.trackCount>0&&this.objectTrackingState.confidence>.12;
    const visualTargetX=trackedTarget?clamp((this.objectTrackingState.predictedX-.5)*2,-1,1):0;
    const visualTargetZ=trackedTarget?clamp((.5-this.objectTrackingState.predictedY)*2,-1,1):0;
    this.predictiveLearningState=selectedPrediction;
    this.motorState=this.motorSystem.update(best,{
      energy:this.emotionState.energy,fear:this.emotionState.fear,stress:this.emotionState.stress,
      balance:near.balance??1,bodyTilt:near.bodyTilt??0,angularMotion:near.angularMotion??0,
      obstacle:Math.max(near.obstacle??0,instincts.whiskers.proximity*.8,instincts.threatPain.avoidance*.7),
      targetX:near.targetX??visualTargetX,targetZ:near.targetZ??visualTargetZ,
      targetConfidence:near.targetConfidence??(trackedTarget?this.objectTrackingState.confidence:0),
      outcomePrediction:selectedPrediction.prediction,predictionConfidence:selectedPrediction.confidence
    },delta);
    this.networkIntegrationState=this.networkIntegration.step({dt:delta,neuronal:neuronalState,sensory:this.sensoryActivity,action:best,actionDrive:this.activity,sleep:this.sleepState,motor:this.motorState,stress:f.stress,reward:this.lastReward,novelty:f.curiosity});
    this.regions.motor_cortex=this.motorState.speed;this.regions.brainstem=Math.max(f.stress,f.lowEnergy*.2);
    this.regions.sleep_system=this.sleepState.pressure;
    const anatomicalSignals={
      cerebral_cortex:Math.max(this.regions.visual_cortex,this.regions.auditory_cortex,this.regions.somatosensory_cortex,this.regions.prefrontal_cortex,this.regions.motor_cortex),
      hippocampus:this.regions.hippocampus,
      cerebellum:this.regions.motor_cortex,
      rest_of_brain:Math.max(this.regions.hypothalamus,this.regions.amygdala,this.regions.brainstem)
    };
    for(const [region,units] of Object.entries(this.anatomicalPopulations)){
      const signal=clamp(anatomicalSignals[region]||0);
      for(const unit of units){
        unit.activation=clamp(unit.activation*.88+signal*.12);
        if(unit.activation>=.72){unit.spikes++;unit.activation=.2;}
      }
    }
    return best;
  }
  persistState(){
    try{localStorage.setItem("digicat-original-brain",JSON.stringify({version:1,weights:this.weights,values:this.values,memories:this.memories.slice(-80),habits:this.memorySystem.habits,lifeExperience:this.lifeExperienceSystem.exportState(),scentMemory:this.scentMemorySystem?.exportState?.(),predictiveLearning:this.predictiveLearningSystem.exportState()}));}catch(_){}
  }
  learn(action,reward){
    if(!ACTIONS.includes(action))return;
    const features=this.featuresByAction[action]||this.lastFeatures;
    if(!features||!Object.keys(features).length)return;
    const r=clamp(reward,-1,1),error=clamp(r-this.values[action],-1,1);
    this.lastReward=r;this.lastPredictionError=error;
    for(const [key,value] of Object.entries(features))
      if(Object.prototype.hasOwnProperty.call(this.weights[action],key))
        this.weights[action][key]=clamp(this.weights[action][key]+.02*error*value,-1,2);
    this.values[action]=clamp(this.values[action]+.08*error,-1,1);
    this.memorySystem.reinforce(action,r,features);
    this.scentMemorySystem?.reinforce(this.scentMemoryState?.lastCategory,r);
    this.predictiveLearningState=this.predictiveLearningSystem.observe(action,r,this.lastPredictiveContexts[action]||{});
    this.persistState();
  }
  stimulate(kind,intensity=.6){
    if(Object.prototype.hasOwnProperty.call(this.stimuli,kind))this.stimuli[kind]=clamp(this.stimuli[kind]+intensity);
  }
  consolidateSleep(){const count=this.memorySystem.consolidate();this.scentMemoryState=this.scentMemorySystem.consolidate();this.memories=this.memorySystem.episodes;this.persistState();return {episodes:count,scent:this.scentMemoryState};}
  stepDetailed(dt,state,near={},stimuli={}){const action=this.step(dt,state,near,stimuli);return {action,confidence:this.lastConfidence,scores:{...this.lastScores},movement:this.motorSystem.snapshot(),state:this.snapshot()};}
  getMotorCommand(){return this.motorSystem.snapshot();}
  getCatlasLabel(voxelValue){return getCatlasLabelByVoxelValue(voxelValue);}
  findCatlasRegions(query){return findCatlasLabels(query);}
  snapshot(){return {version:"DIGI-CAT-Brain-1.0",systems:{fluidBalance:true,thermoregulation:true,immune:true,endocrine:true,autonomic:true,cells:true,neurons:true,neuronDynamics:true,networkIntegration:true,regions:true,synapses:true,sensory:true,multisensoryAttention:true,memory:true,emotions:true,movement:true,sleep:true,homeostasis:true,instincts:true,hunting:true,whiskers:true,soundDirection:true,grooming:true,socialRecognition:true,communication:true,scentMemory:true,spatialNavigation:true,territory:true,threatPain:true,cognition:true,worldLearning:true,predictiveLearning:true,lifeExperience:true,dreamSimulation:true,timeAwareness:true,routineLearning:true,objectManipulation:true,communicationLoop:true,explorationStrategy:true,stressRecovery:true,personContext:true,behaviorChaining:true,developmentHistory:true,objectPermanence:true,causeEffectLearning:true,generalization:true,worldModel:true,motionPrediction:true,socialFeedback:true,multisensoryFusion:true,uncertaintyManagement:true,habitDecay:true,personalityDevelopment:true,bodyAwareness:true,problemSolving:true,attention:true,longTermMemory:true,humanGesture:true,preference:true,expectation:true,socialLearning:true,impulseControl:true},regions:{...this.regions},neuronAtlas:this.neuronAtlas,cellAtlas:this.cellAtlas,regionAtlas:this.regionAtlas,anatomyReference:this.anatomyReference,catlasLabels:this.catlasLabels,synapses:this.synapseNetwork.snapshot(),neuronalDynamics:this.neuronDynamics.snapshot(),networkIntegration:this.networkIntegration.snapshot(),sensory:this.sensorySystem.snapshot(),scentMemory:this.scentMemorySystem.snapshot(),scentDecision:this.scentDecisionState,multisensoryAttention:this.multisensoryAttentionState,objectTracking:this.objectTrackingState,predictiveLearning:this.predictiveLearningSystem.snapshot(),virtualNeuronCounts:{...this.virtualNeuronCounts},anatomicalPopulationUnits:Object.fromEntries(Object.entries(this.anatomicalPopulations).map(([k,v])=>[k,v.length])),activity:{...this.activity},
    rates:{...this.rates},spikes:{...this.spikes},
    memories:this.memories.length,traces:this.memories.length,replayed:0,memory:this.memorySystem.snapshot(),action:this.lastAction,
    reward:this.lastReward,predictionError:this.lastPredictionError,scores:{...this.lastScores},confidence:this.lastConfidence,emotions:this.emotionNeeds.snapshot(),autonomic:this.autonomicSystem.snapshot(),endocrine:this.endocrineSystem.snapshot(),immune:this.immuneSystem.snapshot(),thermoregulation:this.thermoregulationSystem.snapshot(),fluidBalance:this.fluidBalanceSystem.snapshot(),movement:this.motorSystem.snapshot(),sleep:this.sleepSystem.snapshot(),homeostasis:this.homeostasisSystem.snapshot(),instincts:this.instinctSystem.snapshot(),cognition:this.cognitionSystem.snapshot(),worldLearning:this.worldLearningSystem.snapshot(),lifeExperience:this.lifeExperienceSystem.snapshot(),personality:{...this.worldLearningSystem.snapshot().personality},habits:{...this.memorySystem.habits},
    positiveMemories:this.memorySystem.snapshot().positive,negativeMemories:this.memorySystem.snapshot().negative};}
}
