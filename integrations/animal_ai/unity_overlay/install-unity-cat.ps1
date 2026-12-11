$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$unityProject = Join-Path $root "animal-ai-unity"
$sourceModel = Join-Path $root "site\assets\cat.glb"
$sourceScript = Join-Path $root "integrations\animal_ai\unity_overlay\DigicatCatAgentVisual.cs"

if (!(Test-Path (Join-Path $unityProject "Assets\Resources\AAI3Agent.prefab"))) {
    throw "Animal-AI Unity submodule not found. Run: git submodule update --init --recursive"
}
if (!(Test-Path $sourceModel)) { throw "DIGI-CAT model missing: $sourceModel" }

$runtimeDir = Join-Path $unityProject "Assets\DIGICAT\Runtime"
$streamingDir = Join-Path $unityProject "Assets\StreamingAssets\DIGICAT"
New-Item -ItemType Directory -Force -Path $runtimeDir, $streamingDir | Out-Null
Copy-Item -Force $sourceScript (Join-Path $runtimeDir "DigicatCatAgentVisual.cs")
Copy-Item -Force $sourceModel (Join-Path $streamingDir "cat.glb")

$manifestPath = Join-Path $unityProject "Packages\manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
if (-not $manifest.dependencies) { $manifest | Add-Member -NotePropertyName dependencies -NotePropertyValue ([pscustomobject]@{}) }
$manifest.dependencies | Add-Member -Force -NotePropertyName "com.unity.cloud.gltfast" -NotePropertyValue "6.21.0"
$manifest | ConvertTo-Json -Depth 100 | Set-Content -Encoding UTF8 $manifestPath

Write-Host ""
Write-Host "DIGI-CAT Unity overlay installed." -ForegroundColor Green
Write-Host "Open this Unity project: $unityProject"
Write-Host "Unity will install glTFast 6.21.0, then compile the visual bridge."
Write-Host "After Unity finishes importing, build the Animal-AI environment executable."
Write-Host "The original agent physics, sensors and TrainingAgent remain intact; only its visible mesh is replaced."
