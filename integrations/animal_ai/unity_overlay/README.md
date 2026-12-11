# DIGI-CAT Unity cat-agent overlay

This overlay replaces the visible Animal-AI sphere/animal skin with the repository's `site/assets/cat.glb` model **without replacing the Animal-AI TrainingAgent**. The existing Rigidbody, collider, ray sensor, camera sensor, ML-Agents action receiver and arena lifecycle remain on the same agent GameObject.

## Install on Windows

From the DIGI-CAT-Hako repository root, run:

```powershell
git submodule update --init --recursive
powershell -ExecutionPolicy Bypass -File .\integrations\animal_ai\unity_overlay\install-unity-cat.ps1
```

Then open `animal-ai-unity` in Unity Hub. The source project is Unity 6000.0.85f2. The installer adds Unity glTFast 6.21.0 and copies the 30 MB cat GLB into StreamingAssets. Wait for Package Manager and script compilation to finish.

## What the overlay does

- Finds each runtime-created `TrainingAgent`.
- Disables only its old `AnimalSkinManager` and root visual renderer.
- Imports `StreamingAssets/DIGICAT/cat.glb` with glTFast and parents it to that agent.
- Fits the visible model to the existing agent footprint.
- Leaves the original collision and observation/action components untouched.

The cat model is a visual skin in this first pass. It does not yet add articulated leg/neck/ear control, biological sensory organs, or a biological cat nervous system. The existing DIGI-CAT cognitive model selects abstract intentions; the Python bridge maps them into Animal-AI's discrete movement actions. Arena reward is a computational learning signal, not a cat's real-world needs.

## Important: build the Unity player

The Python package normally launches a built Animal-AI Unity player. After the overlay compiles, open File > Build Profiles, select Windows, build the Unity environment (for example, to `animal-ai-unity/Build/AnimalAI.exe`), then run the DIGI-CAT launcher with that exact path:

```powershell
.\\run-digicat-animal-ai.bat --unity-executable ".\\animal-ai-unity\\Build\\AnimalAI.exe"
```

The Python adapter passes this path to `AnimalAIEnvironment(file_name=...)`, so it launches the cat-enabled Player rather than downloading the stock build. Do not expect GitHub Pages to run Unity WebGL or this local Unity project.

## Tuning

In `DigicatCatAgentVisual.cs`, adjust `targetLargestDimension` if the model appears too large/small. If the model faces sideways, adjust the imported model root rotation in `FitModelToAgent` after checking its forward axis.
