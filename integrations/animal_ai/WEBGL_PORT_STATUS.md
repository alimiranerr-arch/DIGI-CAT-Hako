# DIGI-CAT Animal-AI WebGL port

The goal is to run the existing Animal-AI Unity environment in a browser without changing its arena/task definitions, physics rules, or DIGI-CAT model content.

## What is prepared

- The upstream Unity project is pinned to Unity 6000.0.85f2.
- The existing cat visual overlay installer can copy the current `cat.glb` into the Unity StreamingAssets folder.
- `.github/workflows/build-animal-ai-webgl.yml` checks out both upstream submodules, installs the overlay, builds a WebGL player on a hosted GitHub Actions runner, and publishes the player under `site/animal-ai/`.
- The workflow is manual so a WebGL build cannot unexpectedly replace the live Pages site.

## Required repository setup

The hosted Unity build requires a Unity Personal/Pro license file stored as the GitHub Actions repository secret `UNITY_LICENSE`. Do not put a Unity password or license text in source files or chat. The workflow cannot build until this secret is configured.

## Runtime compatibility work still required

A WebGL build alone is not the completed DIGI-CAT browser experiment. The current Python bridge in `run_digicat.py` launches a native Unity player and communicates through the Animal-AI Python/ML-Agents interface. A browser build cannot run that desktop Python process. The browser player therefore needs an in-browser decision bridge that:
1. reads the same Animal-AI agent observations (including ray perception and arena state),
2. invokes the existing JavaScript DIGI-CAT cognitive model,
3. sends the resulting discrete action to the existing Animal-AI TrainingAgent, and
4. preserves the upstream arena lifecycle, scoring, reset, and task logic.

Until that bridge is compiled and tested, the WebGL build pipeline is infrastructure only; it must not be described as a functioning DIGI-CAT web experiment. No arena/task content should be recreated or simplified as a substitute.
