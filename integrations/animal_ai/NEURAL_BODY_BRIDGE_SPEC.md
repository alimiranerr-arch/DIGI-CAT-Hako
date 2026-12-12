# DIGI-CAT Neural-to-Body Bridge
## Technical implementation specification

Status: SPECIFICATION — not yet implemented or runtime-verified.
Date: 2026-12-12

## Purpose

Define one stable interface between the shared DIGI-CAT cognitive brain and two body-control backends. The cognitive brain must not depend on Unity, Three.js, GLB bone names, or a specific renderer.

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
Behavior intent + bounded parameters
       |
       +-----------------------------+
       |                             |
       v                             v
BasicBodyAdapter              AdvancedBodyAdapter
prepared clip selection       joint targets + IK + physics
       |                             |
       +--------------+--------------+
                      |
                      v
               Body feedback
                      |
                      v
             Shared brain memory
```

## Shared brain output contract

The brain should emit a renderer-independent intent object:

- `intent`: one of `idle`, `explore`, `approach`, `avoid`, `play`, `groom`, `eat`, `drink`, `rest`, `orient`.
- `arousal`: normalized 0..1.
- `urgency`: normalized 0..1.
- `gazeTarget`: optional world-space target supplied by the perception layer.
- `locomotion`: optional normalized speed and direction request.
- `posture`: optional semantic posture label.
- `reasonCodes`: short machine-readable reasons for debugging.
- `confidence`: normalized 0..1.

This is a target contract, not a claim that the current CognitiveCatBrain already returns every field.

## Basic Mode adapter

1. Map the semantic intent to an available, licensed animation clip or blend tree.
2. Blend transitions using arousal, urgency, and current body state.
3. Use neutral fallback behavior when a clip is missing.
4. Never assume a clip exists merely because its name appears in a mapping table.
5. Keep the same brain state and memory used by Advanced Body Mode.

## Advanced Body adapter

1. Resolve semantic body channels through a model-specific rig profile.
2. Convert posture and locomotion requests into bounded joint targets.
3. Use inverse kinematics for foot placement and gaze/head orientation where supported.
4. Apply physics-aware limits, damping, and collision constraints.
5. Reject unknown bones, invalid transforms, NaN values, and out-of-range targets.
6. Fall back to a stable neutral pose when rig calibration or control confidence is insufficient.

The adapter must not assume universal cat bone names, axes, joint limits, or a valid skeleton. Each model needs an inspected rig profile before activation.

## Feedback contract

The body adapter reports measured state, not intended state:

- current posture and locomotion state;
- completed, interrupted, or rejected action;
- balance/stability estimate;
- contact/collision events;
- animation or rig capability failures.

The brain may use this feedback for memory and future decisions. Feedback must be timestamped and associated with the action that produced it.

## Safety and stability

- Clamp every numeric output and reject non-finite values.
- Enforce per-joint limits from the verified rig profile.
- Use a neutral safe-state fallback on adapter errors.
- Do not let a language model or untrusted external input write raw joint transforms directly.
- Keep diagnostic logs free of personal or institutionally sensitive data.
- This is an educational/research simulation, not a validated veterinary diagnostic or treatment system.

## Required validation gates

1. Unit-test intent normalization and invalid-input handling.
2. Test Basic Mode with placeholder clips and confirm graceful missing-clip fallback.
3. Inspect a candidate GLB/FBX and verify skin, joints, hierarchy, axes, and limits.
4. Calibrate one rig profile on one verified model.
5. Test Advanced Body at low speed with bounded targets and stability fallback.
6. Verify that switching modes preserves the same cognitive brain state.
7. Run browser/Unity integration tests before marking any WebGL bridge as operational.

## Current blockers

- The repository's recorded `site/assets/cat.glb` has one mesh and no skin, joints, animation clips, or morph targets; it cannot validate skeletal control.
- The 1,000-animation asset package is not available or verified.
- Animal-AI WebGL bridge source is described in `WEBGL_PORT_STATUS.md`, but Unity compilation and real browser runtime tests remain outstanding.
- Candidate rigged model and its commercial license must be verified before production use.

## Definition of done

The bridge is complete only when both adapters pass their tests against the same brain interface, at least one real rigged model passes Advanced Body calibration, mode switching preserves brain state, and the browser build runs successfully. A written specification or source-only prototype does not satisfy this definition.
