$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = (Resolve-Path (Join-Path $scriptDir "../../..")).Path
$unityProject = Join-Path $root "animal-ai-unity"
$sourceModel = Join-Path $root "site/assets/cat.glb"
$overlay = Join-Path $root "integrations/animal_ai/unity_overlay"
$sourceVisual = Join-Path $overlay "DigicatCatAgentVisual.cs"
$brainBridge = Join-Path $overlay "DigicatWebBrainBridge.cs"
$webglPlugin = Join-Path $overlay "DigicatWebBrain.jslib"
$agentSource = Join-Path $unityProject "Assets/Scripts/TrainingAgent.cs"
$environmentManagerSource = Join-Path $unityProject "Assets/Scripts/AAI3EnvironmentManager.cs"

if (!(Test-Path (Join-Path $unityProject "Assets/Resources/AAI3Agent.prefab"))) {
    throw "Animal-AI Unity submodule not found. Run: git submodule update --init --recursive"
}
foreach ($required in @($sourceModel, $sourceVisual, $brainBridge, $webglPlugin, $agentSource, $environmentManagerSource)) {
    if (!(Test-Path $required)) { throw "Required DIGI-CAT/Animal-AI file missing: $required" }
}

$runtimeDir = Join-Path $unityProject "Assets/DIGICAT/Runtime"
$streamingDir = Join-Path $unityProject "Assets/StreamingAssets/DIGICAT"
$pluginDir = Join-Path $unityProject "Assets/Plugins/WebGL"
New-Item -ItemType Directory -Force -Path $runtimeDir, $streamingDir, $pluginDir | Out-Null
Copy-Item -Force $sourceVisual (Join-Path $runtimeDir "DigicatCatAgentVisual.cs")
Copy-Item -Force $brainBridge (Join-Path $runtimeDir "DigicatWebBrainBridge.cs")
Copy-Item -Force $webglPlugin (Join-Path $pluginDir "DigicatWebBrain.jslib")
Copy-Item -Force $sourceModel (Join-Path $streamingDir "cat.glb")

# Patch only the original Heuristic decision entry point. All Animal-AI agent,
# arena, movement, sensor, reward and task implementations remain in place.
$agentText = Get-Content $agentSource -Raw
$lf = [string][char]10
$agentText = $agentText.Replace([string][char]13 + $lf, $lf)
$needle = "public override void Heuristic(in ActionBuffers actionsOut)" + $lf + "    {" + $lf + "        var discreteActionsOut = actionsOut.DiscreteActions;"
$replacement = $needle + $lf + "        if (DigicatWebBrainBridge.TryGetAction(this, discreteActionsOut)) return;"
if (!$agentText.Contains("DigicatWebBrainBridge.TryGetAction(this, discreteActionsOut)")) {
    if (!$agentText.Contains($needle)) {
        throw "TrainingAgent.Heuristic signature changed; refusing to patch an unknown source version."
    }
    $agentText = $agentText.Replace($needle, $replacement)
    Set-Content -Path $agentSource -Value $agentText -Encoding UTF8
}


# The upstream browser experiment disables raycasts for human-only play.
# DIGI-CAT needs the original Animal-AI ray sensor observations, so enable
# that sensor only in the existing WebGL settings block. Keep player mode,
# camera, arenas, tasks, physics and rewards unchanged.
$environmentText = Get-Content $environmentManagerSource -Raw
$environmentText = $environmentText.Replace([string][char]13 + $lf, $lf)
$webglSettingsNeedle = "playerMode = true;" + $lf + "            useCamera = true;" + $lf + "            resolution = 84;" + $lf + "            useRayCasts = false;"
$webglSettingsReplacement = "playerMode = true;" + $lf + "            useCamera = true;" + $lf + "            resolution = 84;" + $lf + "            useRayCasts = true;"
if (!$environmentText.Contains("useRayCasts = true;") -or $environmentText.Contains($webglSettingsNeedle)) {
    if (!$environmentText.Contains($webglSettingsNeedle)) {
        throw "AAI3EnvironmentManager WebGL settings changed; refusing to patch an unknown source version."
    }
    $environmentText = $environmentText.Replace($webglSettingsNeedle, $webglSettingsReplacement)
    Set-Content -Path $environmentManagerSource -Value $environmentText -Encoding UTF8
}

$manifestPath = Join-Path $unityProject "Packages/manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
if (-not $manifest.dependencies) { $manifest | Add-Member -NotePropertyName dependencies -NotePropertyValue ([pscustomobject]@{}) }
$manifest.dependencies | Add-Member -Force -NotePropertyName "com.unity.cloud.gltfast" -NotePropertyValue "6.21.0"
$manifest | ConvertTo-Json -Depth 100 | Set-Content -Encoding UTF8 $manifestPath

Write-Host ""
Write-Host "DIGI-CAT cat visual + browser brain bridge installed." -ForegroundColor Green
Write-Host "Open this Unity project: $unityProject"
Write-Host "Unity will install glTFast 6.21.0 and compile the WebGL adapter."
Write-Host "Build the Animal-AI project for WebGL after Unity finishes importing."
Write-Host "The existing agent, arena, physics, sensors, rewards and task definitions are preserved."
