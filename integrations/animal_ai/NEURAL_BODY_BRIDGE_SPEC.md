# DIGI-CAT Neural-to-Body Bridge
## Technical implementation specification

Status: JOINT, MUSCLE, RESPIRATORY, DIGESTION, GRAVITY/BALANCE, CIRCULATION, IMMUNE, THERMOREGULATION, FLUID BALANCE, EXPANDED SENSORY, VISUAL PERCEPTION, AUDITORY PERCEPTION, OLFACTORY PERCEPTION, SOMATOSENSORY, SCENT-COMMUNICATION PROTOTYPES ADDED — selected isolated Node tests passed; full integration and real-model validation pending.
Date: 2026-12-12

## Implemented source files

- `site/brain/original/neural-body-bridge.js`: shared `NeuralBodyBridge`, `BasicBodyAdapter`, and `AdvancedBodyAdapter`; the bridge can now register emitted commands with an injected feedback engine and forward measured feedback.
- `site/brain/original/neural-body-bridge.test.js`: Node test cases for mode-state continuity, missing-clip fallback, unverified-rig rejection, and bounded targets.
- `site/brain/original/joint-constraint-system.js`: normalized semantic joint-group planner with per-channel limits, rate limiting, and neutral reset.
- `site/brain/original/joint-constraint-system.test.js`: tests for bounds, rate limits, invalid inputs, and neutral reset.
- `site/brain/original/muscle-activation-system.js`: abstract antagonist-pair activation planner with stability co-activation and rate limits.
- `site/brain/original/respiratory-motion-system.js`: normalized breathing-phase and chest-expansion visual cue generator.
- `site/brain/original/digestion-energy-system.js`: bounded abstract food intake, stomach-fill, digestion-progress, energy-reserve, hydration, and appetite cue generator.
- `site/brain/original/digestion-energy-system.test.js`: six tests for bounded outputs, food/water response, activity energy use, safe time/input handling, and reset; all six passed in an isolated Node harness (not the full repository suite).
- `site/brain/original/gravity-balance-system.js`: normalized gravity, tilt, center-of-mass offset, support-margin, contact-confidence, correction, and recovery cue estimator.
- `site/brain/original/gravity-balance-system.test.js`: five tests authored for bounds, instability response, opposing correction, invalid input/time, and reset; execution pending.
- `site/brain/original/circulation-system.js`: normalized pulse phase, pump-strength, flow, vascular-resistance, oxygen-delivery, and perfusion cue generator. It consumes respiratory, energy, hydration, activity, and stability signals.
- `site/brain/original/circulation-system.test.js`: six tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-skin-fur-system.js`: bounded skin-contact, surface-sensitivity, coat-coverage, follicle-activity, fur-lift/motion, hydration, and insulation-proxy cues; consumes external regional contact metadata and is not anatomical skin or hair-growth physiology.
- `site/brain/original/cat-skin-fur-system.test.js`: five isolated Node tests for bounds, contact response, fur-lift cues, coat-coverage proxy, and reset.
- `site/brain/original/cat-tendon-ligament-system.js`: bounded abstract tendon load-transfer, elastic recoil, ligament support, stability, and tissue-recovery cues; not anatomical force or injury prediction.
- `site/brain/original/cat-tendon-ligament-system.test.js`: five isolated Node tests for bounds, muscle-to-tendon transfer, fatigue scaling, strain response, and reset.
- `site/brain/original/cat-muscle-fiber-system.js`: bounded abstract slow/fast fiber recruitment, activation load, fatigue, recovery, available-capacity, and coordination cues; not measured muscle force or validated feline physiology.
- `site/brain/original/cat-muscle-fiber-system.test.js`: five isolated Node 22 tests for bounds, fatigue response, recovery, fast-fiber recruitment, and reset.
- `site/brain/original/cat-bone-remodeling-system.js`: bounded abstract bone-formation/resorption, remodeling-balance, density-proxy, growth-support, strain, and recovery cues; not clinical bone density or anatomy.
- `site/brain/original/cat-bone-remodeling-system.test.js`: five isolated Node tests for bounds, formation, resorption, growth support, and reset.
- `site/brain/original/cat-bone-marrow-system.js`: bounded abstract blood-cell support and marrow workload cues; educational only, not blood counts or hematology.
- `site/brain/original/cat-bone-marrow-system.test.js`: five isolated Node tests for bounds, challenge response, recovery support, workload, and reset.
- `site/brain/original/cat-splenic-coordination-system.js`: bounded abstract immune-surveillance, cell-coordination, response-mobilization, filtering-load, immune-reserve, recovery-support, and coordination-stability cues. Not spleen anatomy, blood-cell counts, pathogen identification, or clinical immune function.
- `site/brain/original/cat-splenic-coordination-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-lymphatic-system.js`: bounded abstract tissue-fluid load, lymph-return, drainage-efficiency, immune-traffic, lymphatic-load, and fluid-balance-support cues. Not lymphatic anatomy, lymph flow measurements, or clinical physiology.
- `site/brain/original/cat-lymphatic-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-pancreatic-regulation-system.js`: bounded abstract glucose-balance, insulin-like/glucagon-like response, uptake/release, regulation-stability, and regulation-load cues. Not hormone concentrations, blood-glucose measurements, or medical physiology.
- `site/brain/original/cat-pancreatic-regulation-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-liver-metabolism-system.js`: bounded abstract nutrient processing, energy-buffer, glucose-availability, storage/mobilization, processing-load, and metabolic-support cues. Not liver anatomy, blood chemistry, or clinical physiology.
- `site/brain/original/cat-liver-metabolism-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-intestinal-system.js`: bounded abstract intestinal motility, transit progress, absorption, nutrient availability, gut-load, digestive-comfort, and feeding cues. Not gastrointestinal anatomy, nutrient chemistry, or clinical physiology.
- `site/brain/original/cat-intestinal-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-fluid-balance-system.js`: bounded abstract fluid-reserve, balance, renal-workload, urine-output, thirst, conservation, electrolyte-stability proxy, and energy-cost cues; not kidney physiology or clinical chemistry.
- `site/brain/original/cat-fluid-balance-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-thermoregulation-system.js`: normalized abstract thermal-comfort, heat/cold load, cooling/warming, panting-like, peripheral-flow, and energy-cost cues; not a physiological temperature model.
- `site/brain/original/cat-thermoregulation-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-immune-system.js`: bounded abstract defense-readiness, inflammation-like, recovery, immune-load, barrier-support, energy-cost, and resolution cues; not an immune-cell or disease model.
- `site/brain/original/cat-immune-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-sensory-system.js`: expands the sensory layer with whisker/proximity, temperature, taste, and proprioception channels while retaining the original five channels.
- `site/brain/original/cat-sensory-system.test.js`: five tests authored; earlier isolated execution was reported, but the test source and repository integration still need a clean re-run.
- `site/brain/original/cat-visual-perception-system.js`: metadata-driven visual perception adapter for bounded object detections, confidence, normalized boxes, distance, motion, attention, obstacle cues, and target cues. It does not process image pixels.
- `site/brain/original/cat-visual-perception-system.test.js`: five focused tests authored; execution pending.
- `site/brain/original/cat-auditory-perception-system.js`: bounded audio-event metadata adapter for sound class, confidence, intensity, distance, direction, orienting, vocalization, human-voice, environmental-noise, and novelty cues. It does not decode audio waveforms or perform speech recognition.
- `site/brain/original/cat-auditory-perception-system.test.js`: five focused tests authored; execution pending.
- `site/brain/original/cat-scent-memory-system.js`: bounded category-level scent experience memory with repeat-exposure counts, familiarity cues, reward updates, export/restore, and an 80-entry cap; not biological olfactory memory.\n- `site/brain/original/cat-scent-memory-system.test.js`: five isolated Node tests for category recall, category separation, invalid-sample filtering, bounded outcome learning, and saved-state restoration.\n- `site/brain/original/cat-scent-communication-system.js`: bounded scent-attention/social-odor cue layer for sniff attention, food/social scent interest, novelty, cautious avoidance-category response, and scent-memory update cues; not chemical identification or pheromone biology.\n- `site/brain/original/cat-scent-communication-system.test.js`: five isolated Node tests for bounded output, food/social cue response, cautious-category labeling, sample cap, and reset.\n- `site/brain/original/cat-olfactory-perception-system.js`: bounded abstract odor-sample adapter for food, cat/human scent categories, plant/outdoor cues, and cautious cleaning-product/smoke-like category flags. It does not identify real chemicals or analyze raw air samples.
- `site/brain/original/cat-olfactory-perception-system.test.js`: five focused tests authored; execution pending.
- `site/brain/original/cat-somatosensory-system.js`: bounded structured-contact adapter for pressure, light touch, vibration, texture, slip, whisker deflection, and temperature cues; no biological nerve-fiber simulation or raw sensor acquisition.
- `site/brain/original/cat-somatosensory-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-proprioception-system.js`: allowlisted, bounded joint-pose metadata adapter for head, spine, limbs, and tail; computes body-awareness, movement, symmetry, and pose-change cues. It requires an external rig/physics adapter and does not read model transforms itself.
- `site/brain/original/cat-proprioception-system.test.js`: five tests passed in an isolated Node 22 harness; full repository integration remains untested.
- `site/brain/original/cat-vestibular-system.js`: bounded vestibular cue adapter for normalized head orientation, angular/linear movement, turning, stabilization, spatial orientation, and fall-risk proxy. It requires external inertial/orientation metadata and is not a biological inner-ear model.
- `site/brain/original/cat-vestibular-system.test.js`: five focused tests authored; execution pending.
- `site/brain/original/respiratory-motion-system.test.js`: four tests for bounded output, activity response, phase continuity, and reset; passed in an isolated Node 22 harness.
- `site/brain/original/muscle-activation-system.test.js`: five tests for normalized output, rate limiting, stability response, missing-input fallback, and neutral reset; all five passed in an isolated Node 22 harness. This is not a full repository or browser/Unity test run.
- The muscle (5), respiratory (4), and existing motor (4) tests passed together in an isolated Node 22 harness (13/13). The digestion/energy tests separately passed 6/6 in an isolated Node harness; they have not yet been run as part of the combined repository suite. Bridge, joint planner, feedback-engine, full repository, browser, and Unity validation remain outstanding.

## Purpose

Provide one stable interface between the shared DIGI-CAT cognitive brain and two body-control backends. The cognitive brain must not depend on Unity, Three.js, GLB bone names, or a specific renderer.

## Architecture

```text
Perception adapters
       |
       v
Normalized observations
       |
       v
Shared CognitiveCatBrain
       |
       v
NeuralBodyBridge: semantic intent + bounded parameters
       |
       +-----------------------------+
       |                             |
       v                             v
BasicBodyAdapter              AdvancedBodyAdapter
licensed clip resolver        verified rig driver
       |                             |
       +--------------+--------------+
                      |
                      v
               Body feedback
                      |
                      v
             Shared brain memory
```

## Current bridge contract

The prototype emits:

- `intent`: current brain action (`eat`, `play`, `rest`, or `explore`).
- `posture`: semantic posture hint.
- `arousal`, `urgency`, and `confidence`: bounded 0..1 values.
- `locomotion`: gait, bounded speed, turn, and normalized direction.
- `balance` and `reflex`.
- `jointIntent`: normalized semantic controls for spine, forelimb group, hindlimb group, head, and tail coordination; each channel is constrained and rate-limited.
- `muscleIntent`: normalized abstract activation levels for opposing flexor/extensor groups and head/tail stabilizers; activation changes are rate-limited.
- `respiratoryIntent`: abstract phase, rate, amplitude, inhale/exhale label, and normalized chest expansion cue.
- `nutritionIntent`: abstract stomach fill, digestion progress, energy reserve, hydration, appetite, absorbed-energy cue, and digestion phase.
- `gravityIntent`: normalized stability, tilt, angular motion, center-of-mass offset, support margin, correction direction, recovery level, and gravity setting.
- `splenicIntent`: abstract normalized immune surveillance, cell coordination, response mobilization, filtering load, immune reserve, recovery support, and coordination stability.
- `lymphaticIntent`: abstract normalized tissue-fluid load, lymph-return cue, drainage efficiency, immune traffic, lymphatic load, and fluid-balance support.
- `pancreaticIntent`: abstract normalized glucose balance, insulin-like and glucagon-like response, glucose uptake/release cues, regulation stability, and regulation load.
- `liverIntent`: abstract normalized nutrient processing, energy buffer, glucose availability, storage and mobilization cues, processing load, and metabolic support.
- `intestinalIntent`: abstract normalized motility, transit progress, absorption cue, nutrient availability, gut load, digestive comfort, and feeding cue.
- `fluidBalanceIntent`: abstract normalized fluid reserve/balance, renal workload, urine-output cue, thirst, conservation mode, electrolyte-stability proxy, and fluid energy cost.
- `thermoregulationIntent`: abstract normalized thermal comfort, heat/cold load, cooling/warming drive, panting-like cue, peripheral-flow cue, and thermal energy cost.
- `immuneIntent`: abstract normalized defense-readiness, inflammation-like, recovery, immune-load, barrier-support, energy-cost, and resolution cues.
- `circulationIntent`: abstract pulse rate/phase, beat event, pump strength, flow, vascular resistance, oxygen-delivery proxy, perfusion proxy, activity demand, and rhythm label.
- `sensoryIntent`: smoothed normalized channels for visual, auditory, touch, smell, balance, whisker/proximity, temperature, taste, and proprioception signals.
- `visionIntent`: bounded object-detection metadata, nearest target type/distance, attention point, motion level, obstacle cue, and target cue.
- `auditoryIntent`: bounded audio-event metadata, nearest sound class/distance/direction, orienting cue, vocalization cue, human-voice cue, and environmental-noise cue.
- `olfactoryIntent`: bounded odor-category metadata, dominant category, food/social/environment cues, novelty, and cautious avoidance-category cue.\n- `scentMemory`: category-level scent experience records and familiarity/reward summary; saved/restored with the browser brain state. `decisionCues(samples)` converts current food, social, outdoor/plant, and cautious-category odor metadata plus learned familiarity/reward into bounded decision cues. Current cautious-category evidence suppresses exploratory/eating/play scores; it does not cause persistent avoidance when no current sample is present. Sleep-triggered software consolidation gently stabilizes repeated/positively reinforced traces and lightly reduces stale familiarity without deleting valid category records. Long-term life-experience summaries also receive scent-category count, familiarity, and reward-association cues.\n- `scentCommunicationIntent`: bounded sniff-attention, investigation, food interest, social-odor attention, familiarity, scent-memory-update, cheek-rub, cautious avoidance, and source-direction cues. These are abstract behavior signals, not pheromone detection, chemical identification, or biological scent memory.
- `somatosensoryIntent`: bounded contact metadata, pressure/light-touch/vibration/texture/slip cues, whisker activity and left/right bias, temperature cue, and protective-attention signal.
- `proprioceptionIntent`: bounded joint-pose summary, pose confidence, body-awareness, head/spine/limb/tail pose cues, movement sense, limb symmetry, and pose novelty.
- `vestibularIntent`: bounded head orientation, angular/linear motion, turn, stabilization, spatial-orientation, and fall-risk proxy cues.
- Gait timing (`cadence`, `stride`, `gaitPhase`, `stancePhase`, `footfall`), support state, recovery blend, and bounded acceleration.
- `sequence`: monotonically increasing command sequence.
- `mode`: `basic` or `advanced`.

This deliberately adapts the current brain's real action set. It does not pretend that future intents such as `groom`, `drink`, or `orient` are already emitted by the current decision layer.

## Basic Mode

The adapter delegates clip lookup to a model-specific resolver. If a clip is unavailable, it returns the configured neutral fallback. The repository does not yet contain a verified licensed clip library wired to this adapter.

## Advanced Body Mode

The adapter refuses to initialize without a model-specific rig profile explicitly marked verified. It sends bounded semantic targets to an injected rig driver; it does not guess bone names, axes, or joint limits and does not write raw transforms itself.

A new `JointConstraintSystem` now creates bounded normalized intent for five broad joint groups and rate-limits changes. These values are abstract control signals, not anatomical angles, verified muscle forces, or universal bone mappings. The new `MuscleActivationSystem` derives bounded activation intents for opposing abstract muscle groups and adds stabilizing co-activation when balance confidence falls or recovery/urgency rises. These are not physiological muscle simulations or force estimates. `RespiratoryMotionSystem` now generates a continuous, bounded chest-motion cue whose abstract rate responds to movement and arousal/stress inputs. It is a visual oscillator, not a physiological breathing model or veterinary reference. `CirculationSystem` combines abstract activity demand with respiratory chest-expansion, energy-reserve, hydration, and balance cues to produce normalized pulse/flow/perfusion indicators. These values are visualization signals only: no real blood-cell transport, vessel network, pressure units, cardiac anatomy, oxygen saturation, or validated physiology is calculated. `GravityBalanceSystem` estimates stability from normalized tilt, angular-motion, support-margin, and contact-confidence inputs, then emits bounded counter-correction and recovery cues. The bridge feeds its stability estimate into joint and muscle intent planning. This is not a rigid-body solver: no mass distribution, collision geometry, ground-contact solver, force integration, or calibrated gravity units are implemented. `DigestionEnergySystem` is a bounded behavioral/visual proxy: food and water intake are supplied as normalized perception events, digestion progresses over simulated time, and activity consumes an abstract energy reserve. It is not a physiological digestive/metabolic model and its values are not veterinary reference ranges. A real rig driver still needs to implement model-specific calibrated joint mapping, IK, physics constraints, collision handling, and neutral-pose fallback. The sensory layer now preserves five existing channels and adds four normalized channels for whisker/proximity, temperature, taste, and proprioception. The cognitive brain maps these into abstract somatosensory, gustatory, and cerebellar activity; these are not receptor-level simulations or measured animal sensor data. Advanced Body receives the current channel snapshot as semantic metadata. `CatVisualPerceptionSystem` consumes externally generated detection metadata (class, confidence, normalized bounding box, normalized distance, and velocity) and exposes a compact scene summary to the brain and body bridge. It does not perform camera capture, image decoding, object recognition, depth estimation, or optical flow; a separately validated vision model/camera adapter must provide detections. `CatAuditoryPerceptionSystem` consumes structured event metadata from an external audio model (event class, confidence, intensity, distance, and direction). It does not capture microphone audio, decode waveforms, identify individual speakers, transcribe speech, or classify raw sound; a separately validated audio model and microphone adapter must provide events. `CatOlfactoryPerceptionSystem` consumes structured odor-category samples from an external sensor/model (category, confidence, intensity, distance, direction, novelty). It does not sample air, identify chemicals, or distinguish real-world substances; a validated odor-sensor frontend is required. `CatSomatosensorySystem` consumes structured contact samples from an external sensor/physics adapter (site, receptor/event class, intensity, confidence, temperature, direction). It does not acquire tactile data, model individual receptors or nerve fibers, or calculate tissue forces; a validated contact/whisker sensor frontend is required. `CatProprioceptionSystem` consumes allowlisted normalized joint-pose metadata from an external rig/physics adapter; it estimates abstract body-awareness, movement, symmetry, and pose-change cues. It does not capture transforms, calculate anatomical kinematics, or simulate biological muscle spindles; no live rig sensor source is connected. `CatVestibularSystem` consumes normalized head orientation and inertial metadata from an external sensor/simulator; it derives abstract turn, stabilization, spatial-orientation, and fall-risk cues. It does not read a physical IMU or simulate the biological vestibular organs; no live sensor feed is connected. `CatAutonomicSystem` derives bounded sympathetic/parasympathetic-style regulation cues from stress, fear, arousal, activity, safety, and recovery metadata. Its outputs are abstract visual/behavioral modifiers forwarded through the bridge; it is not a biological autonomic nerve model, does not calculate clinical heart/breathing rates, and is not a veterinary reference. `CatFluidBalanceSystem` derives bounded fluid-reserve/balance, renal-workload, urine-output, thirst, conservation, electrolyte-stability proxy, and energy-cost cues from normalized water-intake, hydration, activity, heat, and fluid-loss metadata. These are not kidney anatomy, filtration rates, urine measurements, electrolyte concentrations, or clinical thresholds. `CatThermoregulationSystem` derives bounded thermal comfort, heat/cold load, cooling/warming, panting-like, peripheral-flow, and energy-cost cues from normalized ambient/body temperature, activity, humidity, hydration, insulation, and airflow metadata. These are not degrees Celsius, core-temperature measurements, physiological heat-transfer calculations, or veterinary thresholds. `CatImmuneSystem` derives bounded abstract defense-readiness, inflammation-like, recovery, immune-load, barrier-support, energy-cost, and resolution cues from generic environmental-challenge metadata, stress, rest, energy, and hydration. It does not simulate immune cells, pathogens, infection, disease, or clinical inflammation and is not a diagnostic model. `CatEndocrineSystem` derives bounded hormone-inspired signals for stress, sleep pressure, energy, appetite, hydration, metabolic activity, and circadian phase. These are abstract simulation cues, not hormone concentrations, gland models, blood assays, or validated endocrine physiology. The new gait timing fields are semantic phase cues, not measured paw contacts or a physically validated gait.

Current odor cues now add small bounded biases to the shared `eat`, `play`, and `explore` scores: food-category evidence can increase food interest, familiar social odor can increase social attention, and less-familiar outdoor/plant cues can modestly increase investigation. Current cleaning-product/smoke-like category metadata applies a caution penalty; stored memory alone does not trigger avoidance without a current observation. These are software decision heuristics, not real-world chemical detection or animal-safety guarantees.

The scent-memory layer now participates in the existing rest-cycle consolidation trigger and explicit `consolidateSleep()` call. Consolidation is a bounded software-memory operation, not a claim about feline REM processing. The life-experience summary records aggregate scent exposure, familiarity, and reward association; action learning continues to reinforce the most recently recalled scent category.

## Feedback contract — next integration task

The body adapter should report measured state, not intended state:

- current posture and locomotion state;
- completed, interrupted, or rejected action;
- balance/stability estimate;
- contact/collision events;
- animation or rig capability failures.

The new `FeedbackLearningEngine` accepts a command through `registerCommand(command)` and measured outcome metadata through `submitFeedback(feedback)`. It correlates by sequence, rejects stale/unknown/duplicate or malformed feedback, bounds the reward to -1..1, and calls the shared brain's existing `learn(action, reward)` method. It records summary metrics and never accepts raw transforms. The bridge-to-engine software interface is now wired when a `feedbackEngine` is injected. The renderer/adapter host still needs to submit actual measured outcomes; no real body sensor or rig measurement source is connected yet.

## Safety and stability

- Clamp numeric output and reject non-finite values.
- Enforce per-joint limits from the verified rig profile.
- Use a neutral safe-state fallback on adapter errors.
- Never allow untrusted external input to write raw joint transforms directly.
- This is an educational/research simulation, not a validated veterinary diagnostic or treatment system.

## Required validation gates

1. Run all bridge, joint, muscle, respiratory, motor, autonomic, and feedback tests together in the repository's actual ES-module setup; selected component tests have passed only in isolated Node 22 harnesses.
2. Execute the complete motor, bridge, and feedback-engine test suites in the repository's actual module environment.
3. Test Basic Mode with real licensed clips and verify missing-clip fallback.
3. Inspect a candidate GLB/FBX and verify skin, joints, hierarchy, axes, and limits.
4. Calibrate one rig profile on one verified model.
5. Test Advanced Body at low speed with bounded targets and stability fallback.
6. Verify mode switching preserves the same brain instance and memory.
7. Wire measured body feedback to the brain with command-sequence correlation.
8. Run browser/Unity integration tests before marking any WebGL bridge operational.

## Current blockers

- The repository's recorded `site/assets/cat.glb` has one mesh and no skin, joints, animation clips, or morph targets; it cannot validate skeletal control.
- The 1,000-animation asset package is not available or verified.
- Animal-AI WebGL bridge source is described in `WEBGL_PORT_STATUS.md`, but Unity compilation and real browser runtime tests remain outstanding.
- Candidate rigged model and its commercial license must be verified before production use.

## Definition of done

The bridge is complete only when both adapters pass executed tests against the same brain interface, at least one real rigged model passes Advanced Body calibration, mode switching preserves brain state, measured feedback reaches the brain, and the browser build runs successfully. Source-only prototypes do not satisfy this definition.


## Multisensory attention fusion

`site/brain/original/cat-multisensory-attention-system.js` combines normalized outputs from visual, auditory, olfactory, somatosensory, and vestibular adapters. It reports weighted salience, dominant channel, confidence, fused attention coordinates, active channel count, cross-channel agreement, novelty, and urgency. `CognitiveCatBrain` feeds this into cognition attention, an abstract thalamus-region signal, prefrontal preparation, and small bounded exploration/rest score biases. It consumes structured metadata only; it does not process raw camera/microphone streams or simulate biological thalamic circuitry.


## Object tracking and short-term object permanence

`site/brain/original/cat-object-tracking-system.js` maintains bounded tracks from structured visual detections. It retains briefly missing tracks with confidence decay, estimates a short-horizon position from normalized velocity metadata, and selects the strongest nearby target. `CognitiveCatBrain` feeds the selected target identity, visibility, distance, and motion magnitude into `CatWorldLearningSystems` and exposes a snapshot. It does not process camera frames, perform identity recognition, or validate real-world kinematics.


## Öngörülü sonuç öğrenmesi

- Kaynak: `site/brain/original/cat-predictive-learning-system.js`.
- Ortak bilişsel beyin, eylem + hedef türü + uzaklık bandı + yenilik bandı bağlamı için ödül/sonuç tahmini tutar.
- Öğrenme, `CognitiveCatBrain.learn(action, reward)` çağrısıyla gelen sonuçtan beslenir; sonraki karar puanına küçük, güvenle ağırlıklandırılmış bir etki uygular.
- Kayıt sayısı 64 ile sınırlıdır ve yerel beyin durumu ile dışa/içe aktarılabilir.
- Bu, basit çevrimiçi pekiştirmeli öğrenme prototipidir; derin öğrenme, gerçek kedi bilişi veya biyolojik öğrenme doğrulaması değildir.


## Öngörülü hareket ve hedef yönelimi

- `CognitiveCatBrain`, seçilen eylemin tahmin edilmiş sonucunu ve güvenini motor sisteme iletir.
- `CatMotorSystem`, öğrenilmiş sonuçla yaklaşma hızını en fazla yaklaşık %12 oranında ayarlar; engel ve denge refleksleri bu ayardan önce gelir.
- Nesne takip sisteminin tahmini normalize koordinatları, dışarıdan `near.targetX/targetZ` verilmediğinde sınırlı yön komutlarına dönüştürülür. Hedef güveni motor çıktısında korunur.
- Bunlar yazılım prototipi düzeyindedir; kamera algısı, rig, fizik ve gerçek hayvan hareketi üzerinde uçtan uca doğrulanmış değildir.
