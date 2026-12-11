# DIGI-CAT Animal-AI WebGL port

The goal is to run the existing Animal-AI Unity environment in a browser without changing its arena/task definitions, physics rules, or DIGI-CAT brain model.

## Browser decision bridge added

- \`unity_overlay/DigicatWebBrainBridge.cs\` reads the existing TrainingAgent health, Rigidbody velocity, cumulative-reward delta, ray-perception outputs, and a low-resolution camera-variance signal.
- \`unity_overlay/DigicatWebBrain.jslib\` exposes a synchronous Unity WebGL-to-JavaScript call.
- \`site/digicat-web-brain.js\` imports the existing \`CognitiveCatBrain\` class and converts the agent observations into its existing input format. It returns the original Animal-AI two-branch discrete movement action.
- The installer copies the visual and brain bridge, installs the WebGL plugin, and patches only the existing \`TrainingAgent.Heuristic\` entry point. The original keyboard heuristic remains the fallback outside WebGL.
- In WebGL builds, the installer selects ML-Agents \`HeuristicOnly\` so the browser brain supplies decisions. The original TrainingAgent, arena lifecycle, physics, sensors, reward system and task definitions remain in place.

## Build and deployment

The manual GitHub Actions workflow \`.github/workflows/build-animal-ai-webgl.yml\` checks out the upstream Unity submodule, installs both overlays, builds a WebGL player, injects the existing DIGI-CAT JavaScript brain module, and publishes the player under \`site/animal-ai/\`.

The hosted Unity build requires a valid Unity license file stored as the GitHub Actions repository secret \`UNITY_LICENSE\`. Do not put a Unity password or license text in source files or chat.

## Verification status and limitations

The browser bridge is implemented in source but has not yet been compiled by Unity or exercised in a real browser session. It must pass the WebGL build and runtime tests before being called a working web experiment.

The first-pass observation adapter uses the Animal-AI agent's health, velocity, camera pixel variance, ray hit fractions/tags, and reward delta. Semantic tag matches (food/toy/hazard) are best-effort signals; they do not modify or replace any Animal-AI task definitions. The existing DIGI-CAT cognitive model is used without introducing a replacement brain.

No biological consciousness, biological connectome, or real cat brain-copy claim is made. The synapse/neuron structures are computational representations.
