# DIGI-CAT Animal-AI WebGL overlay

This overlay preserves the upstream Animal-AI environment and adds two adapters:

- the existing DIGI-CAT \`cat.glb\` visual, attached to the original \`TrainingAgent\`;
- a WebGL-only decision bridge that forwards the original agent's ray observations, health and reward delta to the existing JavaScript \`CognitiveCatBrain\`.

The upstream Animal-AI browser experiment disables raycasts for keyboard-only play. The installer makes one targeted WebGL settings change (`useRayCasts = true`) so DIGI-CAT can receive the original ray sensor observations. It leaves player mode, camera, arena generation, task YAML, physics, movement and reward logic unchanged.

The original TrainingAgent, arena lifecycle, movement implementation, colliders, physics, sensors, rewards and task definitions remain in use. Only the visual attachment and the decision entry point are adapted.

## Automated hosted build

The repository workflow is:

\`.github/workflows/build-animal-ai-webgl.yml\`

It checks out the Animal-AI Unity submodule, runs the installer, builds the Unity 6000.0.85f2 project for WebGL, injects \`site/digicat-web-brain.js\` into the generated player page and deploys the result under \`site/animal-ai/\`.

The workflow requires a valid Unity license file in the repository Actions secret named \`UNITY_LICENSE\`. Never commit the license file or share its contents in chat. Once that secret exists, run the workflow manually from GitHub Actions.

## Local overlay installation (only for maintainers testing Unity)

From the repository root:

\`\`\`powershell
git submodule update --init --recursive
powershell -ExecutionPolicy Bypass -File .\integrations\animal_ai\unity_overlay\install-unity-cat.ps1
\`\`\`

The installer copies the GLB, C# bridge and WebGL JavaScript plugin into the Unity submodule. It patches only the existing \`TrainingAgent.Heuristic\` method to call the bridge first, keeping the original keyboard heuristic as fallback. It refuses to patch if the upstream method signature differs.

## Validation

Source integration is prepared, but a successful hosted WebGL build and browser runtime test are still required before the web experiment can be considered operational. The first observation adapter maps Animal-AI health, ray clearance and reward deltas into the existing DIGI-CAT brain input format. Object-tag semantics are best-effort and do not modify benchmark tasks.
