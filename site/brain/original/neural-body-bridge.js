import { CognitiveCatBrain } from "./cognitive-brain.js";
import { JointConstraintSystem } from "./joint-constraint-system.js";
import { QuadrupedGaitCoordinator } from "./quadruped-gait-coordinator.js";
import { PawContactEstimator } from "./paw-contact-estimator.js";
import { MuscleActivationSystem } from "./muscle-activation-system.js";
import { RespiratoryMotionSystem } from "./respiratory-motion-system.js";
import { DigestionEnergySystem } from "./digestion-energy-system.js";
import { GravityBalanceSystem } from "./gravity-balance-system.js";
import { CenterOfMassEstimator } from "./center-of-mass-estimator.js";
import { CirculationSystem } from "./circulation-system.js";
import { CatIntestinalSystem } from "./cat-intestinal-system.js";
import { CatLiverMetabolismSystem } from "./cat-liver-metabolism-system.js";
import { CatPancreaticRegulationSystem } from "./cat-pancreatic-regulation-system.js";
import { CatLymphaticSystem } from "./cat-lymphatic-system.js";
import { CatSplenicCoordinationSystem } from "./cat-splenic-coordination-system.js";
import { CatBoneMarrowSystem } from "./cat-bone-marrow-system.js";
import { CatBoneRemodelingSystem } from "./cat-bone-remodeling-system.js";
import { CatMuscleFiberSystem } from "./cat-muscle-fiber-system.js";
import { CatTendonLigamentSystem } from "./cat-tendon-ligament-system.js";
import { CatSkinFurSystem } from "./cat-skin-fur-system.js";
import { CatEyeOculomotorSystem } from "./cat-eye-oculomotor-system.js";
import { CatEarOculomotorSystem } from "./cat-ear-oculomotor-system.js";
import { CatTailControlSystem } from "./cat-tail-control-system.js";
import { CatFacialExpressionSystem } from "./cat-facial-expression-system.js";
import { CatVocalizationSystem } from "./cat-vocalization-system.js";
import { CatScentCommunicationSystem } from "./cat-scent-communication-system.js";

const clamp = (value, min = 0, max = 1) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : min;
};

const INTENT_BY_ACTION = Object.freeze({
  eat: "eat",
  play: "play",
  rest: "rest",
  explore: "explore"
});

const POSTURE_BY_INTENT = Object.freeze({
  eat: "lower-head",
  play: "alert",
  rest: "resting",
  explore: "neutral"
});

/**
 * Renderer-independent bridge from the shared cognitive brain to a body adapter.
 * It deliberately emits semantic, bounded targets rather than writing raw bones.
 */
export class NeuralBodyBridge {
  constructor({ brain = new CognitiveCatBrain(), mode = "basic", feedbackEngine = null, jointSystem = new JointConstraintSystem(), gaitCoordinator = new QuadrupedGaitCoordinator(), pawContactEstimator = new PawContactEstimator(), centerOfMassEstimator = new CenterOfMassEstimator(), muscleSystem = new MuscleActivationSystem(), respiratorySystem = new RespiratoryMotionSystem(), digestionSystem = new DigestionEnergySystem(), gravitySystem = new GravityBalanceSystem(), circulationSystem = new CirculationSystem(), intestinalSystem = new CatIntestinalSystem(), liverSystem = new CatLiverMetabolismSystem(), pancreaticSystem = new CatPancreaticRegulationSystem(), lymphaticSystem = new CatLymphaticSystem(), splenicSystem = new CatSplenicCoordinationSystem(), boneMarrowSystem = new CatBoneMarrowSystem(), boneRemodelingSystem = new CatBoneRemodelingSystem(), muscleFiberSystem = new CatMuscleFiberSystem(), tendonLigamentSystem = new CatTendonLigamentSystem(), skinFurSystem = new CatSkinFurSystem(), eyeSystem = new CatEyeOculomotorSystem(), earSystem = new CatEarOculomotorSystem(), tailSystem = new CatTailControlSystem(), facialSystem = new CatFacialExpressionSystem(), vocalizationSystem = new CatVocalizationSystem(), scentSystem = new CatScentCommunicationSystem(), autonomicSystem = null } = {}) {
    if (mode !== "basic" && mode !== "advanced") {
      throw new TypeError('mode must be "basic" or "advanced"');
    }
    if (feedbackEngine !== null &&
        (typeof feedbackEngine.registerCommand !== "function" ||
         typeof feedbackEngine.submitFeedback !== "function")) {
      throw new TypeError("feedbackEngine must implement registerCommand(command) and submitFeedback(feedback)");
    }
    this.brain = brain;
    this.feedbackEngine = feedbackEngine;
    if (!jointSystem || typeof jointSystem.update !== "function") throw new TypeError("jointSystem must implement update(command, dt)");
    this.jointSystem = jointSystem;
    if (!gaitCoordinator || typeof gaitCoordinator.update !== "function") throw new TypeError("gaitCoordinator must implement update(input)");
    this.gaitCoordinator = gaitCoordinator;
    if (!pawContactEstimator || typeof pawContactEstimator.update !== "function") throw new TypeError("pawContactEstimator must implement update(contacts, dt)");
    this.pawContactEstimator = pawContactEstimator;
    if (!centerOfMassEstimator || typeof centerOfMassEstimator.update !== "function") throw new TypeError("centerOfMassEstimator must implement update(segments)");
    this.centerOfMassEstimator = centerOfMassEstimator;
    if (!muscleSystem || typeof muscleSystem.update !== "function") throw new TypeError("muscleSystem must implement update(input, dt)");
    this.muscleSystem = muscleSystem;
    if (!respiratorySystem || typeof respiratorySystem.update !== "function") throw new TypeError("respiratorySystem must implement update(input, dt)");
    this.respiratorySystem = respiratorySystem;
    if (!digestionSystem || typeof digestionSystem.update !== "function") throw new TypeError("digestionSystem must implement update(input, dt)");
    this.digestionSystem = digestionSystem;
    if (!gravitySystem || typeof gravitySystem.update !== "function") throw new TypeError("gravitySystem must implement update(input, dt)");
    this.gravitySystem = gravitySystem;
    if (!circulationSystem || typeof circulationSystem.update !== "function") throw new TypeError("circulationSystem must implement update(input, dt)");
    this.circulationSystem = circulationSystem;
    this.intestinalSystem = intestinalSystem;
    this.liverSystem = liverSystem;
    this.pancreaticSystem = pancreaticSystem;
    this.lymphaticSystem = lymphaticSystem;
    this.splenicSystem = splenicSystem;
    this.boneMarrowSystem = boneMarrowSystem;
    this.boneRemodelingSystem = boneRemodelingSystem;
    this.muscleFiberSystem = muscleFiberSystem;
    this.tendonLigamentSystem = tendonLigamentSystem;
    this.skinFurSystem = skinFurSystem;
    if (!eyeSystem || typeof eyeSystem.update !== "function") throw new TypeError("eyeSystem must implement update(input, dt)");
    this.eyeSystem = eyeSystem;
    if (!earSystem || typeof earSystem.update !== "function") throw new TypeError("earSystem must implement update(input, dt)");
    this.earSystem = earSystem;
    if (!tailSystem || typeof tailSystem.update !== "function") throw new TypeError("tailSystem must implement update(input, dt)");
    this.tailSystem = tailSystem;
    if (!facialSystem || typeof facialSystem.update !== "function") throw new TypeError("facialSystem must implement update(input, dt)");
    this.facialSystem = facialSystem;
    if (!vocalizationSystem || typeof vocalizationSystem.update !== "function") throw new TypeError("vocalizationSystem must implement update(input, dt)");
    this.vocalizationSystem = vocalizationSystem;
    if (!scentSystem || typeof scentSystem.update !== "function") throw new TypeError("scentSystem must implement update(input, dt)");
    this.scentSystem = scentSystem;
    if (autonomicSystem) this.brain.autonomicSystem = autonomicSystem;
    this.autonomicSystem = this.brain.autonomicSystem;
    if (!this.autonomicSystem || typeof this.autonomicSystem.update !== "function") throw new TypeError("autonomicSystem must implement update(input, dt)");
    this.mode = mode;
    this.sequence = 0;
    this.lastCommand = null;
  }

  setMode(mode) {
    if (mode !== "basic" && mode !== "advanced") {
      throw new TypeError('mode must be "basic" or "advanced"');
    }
    // The brain instance is intentionally preserved across mode switches.
    this.mode = mode;
    return this.mode;
  }

  step(dt, state = {}, perception = {}, stimuli = {}) {
    const result = this.brain.stepDetailed(dt, state, perception, stimuli);
    const intent = INTENT_BY_ACTION[result.action] || "explore";
    const movement = result.movement || {};
    const pawContactIntent = this.pawContactEstimator.update(perception.pawContacts ?? stimuli.pawContacts ?? {}, dt);
    const centerOfMassIntent = this.centerOfMassEstimator.update(perception.bodySegments ?? stimuli.bodySegments ?? {});
    const suppliedComX = Number(perception.centerOfMassX);
    const suppliedComZ = Number(perception.centerOfMassZ);
    const centerOfMassX = Number.isFinite(suppliedComX) ? suppliedComX : centerOfMassIntent.available ? centerOfMassIntent.x : undefined;
    const centerOfMassZ = Number.isFinite(suppliedComZ) ? suppliedComZ : centerOfMassIntent.available ? centerOfMassIntent.z : undefined;
    const suppliedContactConfidence = Number(perception.contactConfidence);
    const contactConfidence = Number.isFinite(suppliedContactConfidence)
      ? clamp(suppliedContactConfidence)
      : pawContactIntent.sensorDataPresent
        ? pawContactIntent.averageConfidence
        : 1;
    const gravityIntent = this.gravitySystem.update({tiltX:perception.tiltX,tiltZ:perception.tiltZ,bodyTilt:perception.bodyTilt,angularMotion:perception.angularMotion,centerOfMassX,centerOfMassZ,supportMargin:perception.supportMargin,contactConfidence,pawContactIntent},dt);
    const jointIntent = this.jointSystem.update({posture:POSTURE_BY_INTENT[intent] || "neutral",locomotion:movement,balance:gravityIntent.stability,balanceCorrectionX:gravityIntent.correctionX,balanceCorrectionZ:gravityIntent.correctionZ,urgency:Math.max(this.brain.emotionState?.fear ?? 0,this.brain.emotionState?.stress ?? 0)},dt);
    const limbGaitIntent = this.gaitCoordinator.update({gait:typeof movement.gait === "string" ? movement.gait : "idle",gaitPhase:movement.gaitPhase,speed:movement.speed});
    const muscleIntent = this.muscleSystem.update({jointIntent,balance:gravityIntent.stability,urgency:Math.max(this.brain.emotionState?.fear ?? 0,this.brain.emotionState?.stress ?? 0),recovery:movement.recovery,gait:movement.gait},dt);
    const autonomicIntent = this.autonomicSystem.snapshot();
    const respiratoryIntent = this.respiratorySystem.update({activity:movement.speed,arousal:Math.max(this.brain.emotionState?.arousal ?? 0,autonomicIntent.alertness),stress:Math.max(this.brain.emotionState?.stress ?? 0,autonomicIntent.stressLoad),autonomicDrive:autonomicIntent.breathingModifier},dt);
    const nutritionIntent = this.digestionSystem.update({foodIntake:clamp(perception.foodIntake ?? (perception.eating===true ? 0.65 : 0)),waterIntake:clamp(perception.waterIntake ?? (perception.drinking===true ? 0.65 : 0)),activity:movement.speed,resting:intent==="rest"},dt);
    const intestinalIntent = this.intestinalSystem.update({foodIntake:perception.foodIntake??(perception.eating===true?.65:0),digestionProgress:nutritionIntent.digestionProgress,stomachFill:nutritionIntent.stomachFill,energyReserve:nutritionIntent.energyReserve,activity:movement.speed,hydration:nutritionIntent.hydration,stress:this.brain.emotionState?.stress??0,rest:intent==="rest"?.8:0},dt);
    const liverIntent = this.liverSystem.update({absorbedNutrients:intestinalIntent.absorptionCue,intestinalAbsorption:intestinalIntent.absorptionCue,energyReserve:nutritionIntent.energyReserve,activity:movement.speed,hydration:nutritionIntent.hydration,stress:this.brain.emotionState?.stress??0,fasting:intent==="eat"?0:clamp(1-nutritionIntent.stomachFill)},dt);
    const pancreaticIntent = this.pancreaticSystem.update({glucoseAvailability:liverIntent.glucoseAvailability,energyReserve:nutritionIntent.energyReserve,absorbedNutrients:intestinalIntent.absorptionCue,activity:movement.speed,stress:this.brain.emotionState?.stress??0,fasting:intent==="eat"?0:clamp(1-nutritionIntent.stomachFill)},dt);
    const circulationIntent = this.circulationSystem.update({activity:movement.speed,arousal:Math.max(this.brain.emotionState?.arousal ?? 0,autonomicIntent.alertness),stress:Math.max(this.brain.emotionState?.stress ?? 0,autonomicIntent.stressLoad),autonomicDrive:autonomicIntent.heartRateModifier,respiratoryCue:respiratoryIntent.chestExpansion,energyReserve:nutritionIntent.energyReserve,hydration:nutritionIntent.hydration,stability:gravityIntent.stability},dt);
    const lymphaticIntent = this.lymphaticSystem.update({tissueFluid:perception.tissueFluid??.25,circulationFlow:circulationIntent.flow??circulationIntent.oxygenDelivery??.5,movement:movement.speed,hydration:nutritionIntent.hydration,immuneActivity:this.brain.immuneSystem?.snapshot?.().defenseReadiness??.2,inflammationCue:this.brain.immuneSystem?.snapshot?.().inflammationCue??0,stress:this.brain.emotionState?.stress??0},dt);
    const immuneSnapshot = this.brain.immuneSystem?.snapshot?.() ?? {};
    const splenicIntent = this.splenicSystem.update({immuneLoad:immuneSnapshot.immuneLoad,defenseReadiness:immuneSnapshot.defenseReadiness,inflammationSignal:immuneSnapshot.inflammationSignal,circulationFlow:circulationIntent.flow??circulationIntent.oxygenDelivery??.5,lymphTraffic:lymphaticIntent.immuneTrafficCue,energyReserve:nutritionIntent.energyReserve,stress:this.brain.emotionState?.stress??0,challengeCue:perception.immuneChallenge??0},dt);
    const boneMarrowIntent = this.boneMarrowSystem.update({immuneLoad:immuneSnapshot.immuneLoad,defenseReadiness:immuneSnapshot.defenseReadiness,energyReserve:nutritionIntent.energyReserve,hydration:nutritionIntent.hydration,circulationFlow:circulationIntent.flow??circulationIntent.oxygenDelivery??.5,rest:intent==="rest"?.8:.35,challengeCue:perception.immuneChallenge??0,stress:this.brain.emotionState?.stress??0},dt);
    const boneRemodelingIntent = this.boneRemodelingSystem.update({loadBearingActivity:movement.speed,mineralNutrition:perception.mineralNutrition??.5,energyReserve:nutritionIntent.energyReserve,growthStage:perception.growthStage??.35,recovery:movement.recovery??(intent==="rest"?.8:.45),stress:this.brain.emotionState?.stress??0,mechanicalStrain:perception.mechanicalStrain??0,growthSignal:this.brain.endocrineSystem?.snapshot?.().growthSignal??.5},dt);
    const muscleFiberIntent = this.muscleFiberSystem.update({muscleIntent,activity:movement.speed,urgency:Math.max(this.brain.emotionState?.fear??0,this.brain.emotionState?.stress??0),energyReserve:nutritionIntent.energyReserve,rest:intent==="rest"?.9:0,perfusion:circulationIntent.perfusion??circulationIntent.oxygenDelivery??.5,coordination:gravityIntent.stability},dt);
    const tendonLigamentIntent = this.tendonLigamentSystem.update({muscleIntent,muscleFiberIntent,jointIntent,balance:gravityIntent.stability,mechanicalStrain:perception.mechanicalStrain??0,jointAsymmetry:perception.jointAsymmetry??0,recovery:movement.recovery??(intent==="rest"?.8:.4)},dt);
    const somatosensorySnapshot = this.brain.somatosensorySystem?.snapshot?.() ?? {};
    const skinFurIntent = this.skinFurSystem.update({contacts:perception.skinContacts??stimuli.skinContacts??[],coatCoverage:perception.coatCoverage,skinHydration:perception.skinHydration,surfaceSensitivity:perception.surfaceSensitivity,arousal:autonomicIntent.alertness,coldLoad:this.brain.thermoregulationSystem?.snapshot?.().coldLoad??0,airflow:perception.airflow,bodyMotion:movement.speed},dt);
    const visualSnapshot = this.brain.visualPerceptionSystem?.snapshot?.() ?? {};
    const eyeIntent = this.eyeSystem.update({ambientLight:perception.ambientLight??stimuli.ambientLight??.5,arousal:autonomicIntent.alertness,attentionX:visualSnapshot.attentionX??0,attentionY:visualSnapshot.attentionY??0,fixationConfidence:visualSnapshot.targetCue??visualSnapshot.visualActivity??.5,blink:perception.blink===true},dt);
    const auditorySnapshot = this.brain.auditoryPerceptionSystem?.snapshot?.() ?? {};
    const earIntent = this.earSystem.update({audioEvents:auditorySnapshot.events??perception.audioEvents??stimuli.audioEvents??[],directionX:auditorySnapshot.directionX,intensity:auditorySnapshot.intensity,confidence:auditorySnapshot.confidence,distance:auditorySnapshot.distance,orientingCue:auditorySnapshot.orientingCue,alertness:autonomicIntent.alertness},dt);
    const tailIntent = this.tailSystem.update({speed:movement.speed,turn:movement.turn,balance:gravityIntent.stability,recovery:movement.recovery,angularMotion:perception.angularMotion,stress:this.brain.emotionState?.stress??autonomicIntent.stressLoad,fear:this.brain.emotionState?.fear??0,arousal:autonomicIntent.alertness},dt);
    const facialIntent = this.facialSystem.update({fear:this.brain.emotionState?.fear,stress:this.brain.emotionState?.stress,curiosity:this.brain.emotionState?.curiosity,comfort:this.brain.emotionState?.comfort,arousal:autonomicIntent.alertness,playfulness:this.brain.emotionState?.playNeed,attention:this.brain.visualPerceptionSystem?.snapshot?.().attentionConfidence??.3,blink:eyeIntent.blinkClosure,pupilDilation:eyeIntent.pupilDilation,earPin:earIntent.pinningCue,whiskerActivity:this.brain.somatosensorySystem?.snapshot?.().whiskerActivity},dt);
    const vocalizationIntent = this.vocalizationSystem.update({fear:this.brain.emotionState?.fear,stress:this.brain.emotionState?.stress,hunger:this.brain.emotionState?.hunger,thirst:this.brain.emotionState?.thirst,curiosity:this.brain.emotionState?.curiosity,comfort:this.brain.emotionState?.comfort,playNeed:this.brain.emotionState?.playNeed,socialNeed:this.brain.emotionState?.socialNeed,energy:this.brain.emotionState?.energy,arousal:autonomicIntent.alertness,attention:this.brain.visualPerceptionSystem?.snapshot?.().attentionConfidence??.3,safe:this.brain.emotionState?.safety},dt);
    const olfactorySnapshot = this.brain.olfactoryPerceptionSystem?.snapshot?.() ?? {};
    const scentCommunicationIntent = this.scentSystem.update({odorSamples:perception.odorSamples??stimuli.odorSamples??[],olfactoryActivity:olfactorySnapshot.olfactoryActivity,socialScentCue:olfactorySnapshot.socialScentCue,foodCue:olfactorySnapshot.foodCue,avoidanceCue:olfactorySnapshot.avoidanceCue,stress:this.brain.emotionState?.stress??0},dt);
    const command = Object.freeze({
      sequence: ++this.sequence,
      mode: this.mode,
      intent,
      posture: POSTURE_BY_INTENT[intent] || "neutral",
      arousal: clamp(this.brain.emotionState?.arousal ?? this.brain.emotionState?.stress ?? 0),
      urgency: clamp(Math.max(
        this.brain.emotionState?.fear ?? 0,
        this.brain.emotionState?.stress ?? 0
      )),
      confidence: clamp(result.confidence),
      locomotion: Object.freeze({
        gait: typeof movement.gait === "string" ? movement.gait : "idle",
        speed: clamp(movement.speed),
        cadence: clamp(movement.cadence),
        stride: clamp(movement.stride, 0, 0.72),
        gaitPhase: clamp(movement.gaitPhase),
        stancePhase: clamp(movement.stancePhase),
        footfall: movement.footfall === true,
        acceleration: clamp(movement.acceleration, -1, 1),
        support: ["stable", "cautious", "recovering"].includes(movement.support) ? movement.support : "stable",
        recovery: clamp(movement.recovery),
        turn: clamp(movement.turn, -Math.PI, Math.PI),
        direction: Object.freeze({
          x: clamp(movement.target?.x, -1, 1),
          z: clamp(movement.target?.z, -1, 1)
        })
      }),
      jointIntent,
      limbGaitIntent,
      pawContactIntent,
      centerOfMassIntent,
      muscleIntent,
      respiratoryIntent,
      nutritionIntent,
      intestinalIntent,
      liverIntent,
      pancreaticIntent,
      lymphaticIntent,
      splenicIntent,
      boneMarrowIntent,
      boneRemodelingIntent,
      muscleFiberIntent,
      tendonLigamentIntent,
      skinFurIntent,
      eyeIntent,
      earIntent,
      tailIntent,
      facialIntent,
      vocalizationIntent,
      scentCommunicationIntent,
      gravityIntent,
      circulationIntent,
      autonomicIntent,
      endocrineIntent: this.brain.endocrineSystem?.snapshot?.() ?? Object.freeze({stressSignal:0,sleepSignal:0,energySignal:.5,appetiteSignal:.5,metabolicSignal:.5,hydrationSignal:.5,circadianSignal:.5}),
      immuneIntent: this.brain.immuneSystem?.snapshot?.() ?? Object.freeze({defenseReadiness:.25,inflammationSignal:0,recoverySignal:.2,immuneLoad:0,barrierSupport:.5,energyCost:0,resolutionProgress:0}),
      thermoregulationIntent: this.brain.thermoregulationSystem?.snapshot?.() ?? Object.freeze({thermalComfort:.8,heatLoad:0,coldLoad:0,coolingDrive:0,warmingDrive:0,pantingCue:0,peripheralFlowCue:.5,thermalEnergyCost:0}),
      fluidBalanceIntent: this.brain.fluidBalanceSystem?.snapshot?.() ?? Object.freeze({fluidReserve:.7,fluidBalance:.7,renalWorkload:.15,urineOutputCue:.35,thirstDrive:.2,conservationMode:0,electrolyteStabilityProxy:.7,fluidEnergyCost:0}),
      sensoryIntent: Object.freeze({...this.brain.sensoryActivity}),
      visionIntent: this.brain.visualPerceptionSystem?.snapshot?.() ?? Object.freeze({objectCount:0,visualActivity:0,motionLevel:0,obstacleCue:0,targetCue:0}),
      auditoryIntent: this.brain.auditoryPerceptionSystem?.snapshot?.() ?? Object.freeze({eventCount:0,auditoryActivity:0,orientingCue:0,vocalCue:0,humanVoiceCue:0}),
      olfactoryIntent: this.brain.olfactoryPerceptionSystem?.snapshot?.() ?? Object.freeze({sampleCount:0,olfactoryActivity:0,foodCue:0,socialScentCue:0,environmentCue:0,avoidanceCue:0}),
      somatosensoryIntent: this.brain.somatosensorySystem?.snapshot?.() ?? Object.freeze({contactCount:0,touchActivity:0,pressure:0,whiskerActivity:0,slipCue:0,protectiveAttention:0}),
      proprioceptionIntent: this.brain.proprioceptionSystem?.snapshot?.() ?? Object.freeze({jointCount:0,poseConfidence:0,bodyAwareness:0,movementSense:0,limbSymmetry:0}),
      vestibularIntent: this.brain.vestibularSystem?.snapshot?.() ?? Object.freeze({orientationConfidence:0,angularMotion:0,linearMotion:0,turnCue:0,stabilizationCue:0,spatialOrientation:0,fallRiskCue:0}),
      balance: gravityIntent.stability,
      reflex: typeof movement.reflex === "string" ? movement.reflex : "none",
      reasonCodes: Object.freeze([String(result.action)]),
      timestamp: this.sequence
    });
    this.lastCommand = command;
    if (this.feedbackEngine && !this.feedbackEngine.registerCommand(command)) {
      throw new Error(`Feedback engine rejected command sequence ${command.sequence}`);
    }
    return command;
  }

  submitBodyFeedback(feedback) {
    if (!this.feedbackEngine) {
      return { accepted: false, reason: "feedback-engine-not-configured" };
    }
    return this.feedbackEngine.submitFeedback(feedback);
  }

  snapshot() {
    return {
      mode: this.mode,
      feedback: this.feedbackEngine?.snapshot?.() ?? null,
      sequence: this.sequence,
      lastCommand: this.lastCommand,
      brain: this.brain.snapshot()
    };
  }
}

/**
 * Basic Mode chooses a clip through a caller-provided, model-specific resolver.
 * Missing clips safely resolve to the caller's neutral clip (or null).
 */
export class BasicBodyAdapter {
  constructor({ resolveClip, neutralClip = null } = {}) {
    if (typeof resolveClip !== "function") {
      throw new TypeError("BasicBodyAdapter requires resolveClip(command)");
    }
    this.resolveClip = resolveClip;
    this.neutralClip = neutralClip;
  }

  apply(command) {
    const clip = this.resolveClip(command);
    return {
      mode: "basic",
      intent: command.intent,
      clip: clip ?? this.neutralClip,
      fallback: clip == null
    };
  }
}

/**
 * Advanced Mode produces bounded semantic targets for a separately calibrated
 * rig driver. No universal bone names or raw transform writes are assumed.
 */
export class AdvancedBodyAdapter {
  constructor({ rigProfile, driveRig } = {}) {
    if (!rigProfile || rigProfile.verified !== true) {
      throw new Error("Advanced Body requires a verified, model-specific rig profile");
    }
    if (typeof driveRig !== "function") {
      throw new TypeError("AdvancedBodyAdapter requires driveRig(targets, rigProfile)");
    }
    this.rigProfile = rigProfile;
    this.driveRig = driveRig;
  }

  apply(command) {
    const targets = Object.freeze({
      posture: command.posture,
      jointIntent: Object.freeze({...command.jointIntent}),
      limbGaitIntent: command.limbGaitIntent,
      muscleIntent: Object.freeze({...command.muscleIntent}),
      respiratoryIntent: Object.freeze({...command.respiratoryIntent}),
      nutritionIntent: Object.freeze({...command.nutritionIntent}),
      intestinalIntent: Object.freeze({...command.intestinalIntent}),
      liverIntent: Object.freeze({...command.liverIntent}),
      pancreaticIntent: Object.freeze({...command.pancreaticIntent}),
      lymphaticIntent: Object.freeze({...command.lymphaticIntent}),
      splenicIntent: Object.freeze({...command.splenicIntent}),
      boneMarrowIntent: Object.freeze({...command.boneMarrowIntent}),
      boneRemodelingIntent: Object.freeze({...command.boneRemodelingIntent}),
      muscleFiberIntent: Object.freeze({...command.muscleFiberIntent}),
      tendonLigamentIntent: Object.freeze({...command.tendonLigamentIntent}),
      skinFurIntent: Object.freeze({...command.skinFurIntent}),
      eyeIntent: Object.freeze({...command.eyeIntent}),
      earIntent: Object.freeze({...command.earIntent}),
      tailIntent: Object.freeze({...command.tailIntent}),
      facialIntent: Object.freeze({...command.facialIntent}),
      vocalizationIntent: Object.freeze({...command.vocalizationIntent}),
      scentCommunicationIntent: Object.freeze({...command.scentCommunicationIntent}),
      gravityIntent: Object.freeze({...command.gravityIntent}),
      circulationIntent: Object.freeze({...command.circulationIntent}),
      autonomicIntent: Object.freeze({...command.autonomicIntent}),
      endocrineIntent: Object.freeze({...command.endocrineIntent}),
      immuneIntent: Object.freeze({...command.immuneIntent}),
      thermoregulationIntent: Object.freeze({...command.thermoregulationIntent}),
      fluidBalanceIntent: Object.freeze({...command.fluidBalanceIntent}),
      sensoryIntent: Object.freeze({...command.sensoryIntent}),
      visionIntent: command.visionIntent,
      auditoryIntent: command.auditoryIntent,
      olfactoryIntent: command.olfactoryIntent,
      somatosensoryIntent: command.somatosensoryIntent,
      proprioceptionIntent: command.proprioceptionIntent,
      vestibularIntent: command.vestibularIntent,
      gait: command.locomotion.gait,
      speed: clamp(command.locomotion.speed),
      cadence: clamp(command.locomotion.cadence),
      stride: clamp(command.locomotion.stride, 0, 0.72),
      gaitPhase: clamp(command.locomotion.gaitPhase),
      stancePhase: clamp(command.locomotion.stancePhase),
      footfall: command.locomotion.footfall === true,
      acceleration: clamp(command.locomotion.acceleration, -1, 1),
      support: ["stable", "cautious", "recovering"].includes(command.locomotion.support) ? command.locomotion.support : "stable",
      recovery: clamp(command.locomotion.recovery),
      turn: clamp(command.locomotion.turn, -Math.PI, Math.PI),
      direction: command.locomotion.direction,
      balance: clamp(command.balance),
      urgency: clamp(command.urgency),
      reflex: command.reflex
    });
    try {
      const result = this.driveRig(targets, this.rigProfile);
      return { mode: "advanced", accepted: result !== false, targets };
    } catch (error) {
      return {
        mode: "advanced",
        accepted: false,
        fallback: "neutral",
        reason: error instanceof Error ? error.message : "rig-driver-error"
      };
    }
  }
}
