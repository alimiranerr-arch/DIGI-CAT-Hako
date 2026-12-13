# Unity semantic command receiver

`DigicatRigCommandReceiver.cs` is the Unity-side input endpoint for a serialized command from `NeuralBodyBridge.step()`.

## Expected JSON fields
- `sequence`: monotonically increasing command number.
- `jointIntent`: `spineFlex`, `forelimbDrive`, `hindlimbDrive`, `headPitch`, `tailCounterbalance`.
- `locomotion`: `gait`, `speed`, `gaitPhase`.

The receiver rejects malformed, incomplete, or out-of-order commands; clamps all numeric controls; and returns the rig toward its rest pose when the command stream times out.

## Unity setup
1. Add `DigicatRigDriver` and `DigicatRigCommandReceiver` to the rigged cat model root.
2. Assign the rig bones in `DigicatRigDriver`.
3. Obtain a JSON command from the shared brain runtime and call `ApplyCommandJson(json)` on the receiver.
4. Supply commands from one controlled update loop. Do not call it concurrently from multiple threads.

## Transport boundary
This receiver deliberately has no networking code. WebGL JavaScript plugins, Android/Quest native code, local C# brain execution, and remote services have different transport constraints. Choose and validate the transport separately for each target. The existing browser-only `DigicatGetAction` plugin returns Animal-AI discrete actions; it is not a full semantic rig-command transport and does not automatically feed this receiver.

## Validation status
Source-level contract only. Unity compilation, Android/Quest transport, model rig assignment, and runtime motion tests remain pending.
