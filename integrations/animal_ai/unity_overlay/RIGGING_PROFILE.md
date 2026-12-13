# DIGI-CAT Blender rig → Unity profile

## Purpose
This is the first Unity-side rig adapter contract. The brain continues to emit bounded semantic values; this driver maps them onto explicitly assigned bones. It does not guess bone names and does not claim a biologically validated skeleton.

## Blender armature checklist
Create a deforming armature and bind the cat mesh with weights. Keep a clear neutral/rest pose and export as GLB with the armature and skin enabled.

Required transform assignments in Unity:
- Spine: one central spine control bone (or a representative torso bone).
- Head: head/neck control bone.
- Left/right front: shoulder or upper forelimb control bones.
- Left/right hind: hip or upper hindlimb control bones.
- Tail segments: ordered from base to tip.

Optional articulated limb chains can now be assigned instead of the four single-bone limb bindings. For each limb, populate its chain array in proximal-to-distal order (for example, shoulder → elbow → wrist on a front limb, or hip → knee → hock on a hind limb). Each entry has its own local axis, sign, and angular limit. When a chain array is non-empty, it replaces that limb's single-bone fallback. This is a configurable rigging interface, not a claim that one generic signal reproduces every joint's real feline biomechanics.

Recommended later additions (not yet driven): jaw, ears, eyelids, paws/toes, additional spine sections, and facial blend shapes. Multi-joint limb chains are now supported as configurable bindings, but their gait coordination still needs model-specific calibration.

## Unity setup
1. Import the rigged GLB into the Unity project.
2. Add `DigicatRigDriver` to the model root.
3. Assign each Transform in the Inspector. Add tail bindings in base-to-tip order.
4. Press Play and capture the neutral pose before connecting live brain output.
5. Calibrate each local axis, sign, and maxDegrees for the actual model. Start with small limits.
6. Connect `NeuralBodyBridge` outputs to `ApplySemanticPose` from a single Unity update loop.

## Current semantic channels
- `spineFlex`, `forelimbDrive`, `hindlimbDrive`, `headPitch`, `tailCounterbalance`
- `gaitPhase`, `speed`

All are normalized and clamped. The default output scale is intentionally conservative. The gait in this first adapter is a placeholder for integration testing, not a final feline gait or anatomical motion model.

## Validation gates
- Confirm the mesh has a SkinnedMeshRenderer and a valid root bone.
- Confirm every assigned transform belongs to the imported armature.
- Check for mesh deformation, joint inversion, foot sliding, and ground penetration.
- Calibrate on the actual model before enabling autonomous movement.
- Do not mark Advanced Body as verified until the model-specific rig profile and movement tests pass.

## Known limitation
The current repository's `site/assets/cat.glb` was previously inspected as a single mesh without a skin, skeleton, animation clips, or morph targets. This adapter prepares the Unity-side contract only; a rigged cat asset and Unity runtime validation are still required.
