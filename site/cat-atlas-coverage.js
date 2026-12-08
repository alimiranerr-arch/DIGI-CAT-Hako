export function summarizeCatlasSurfaceCoverage(voxelCounts, surfaceTriangleLabels) {
  const volumeLabels = [...voxelCounts.entries()]
    .filter(([label, count]) => Number.isFinite(Number(label)) && Number(label) !== 0 && Number.isInteger(count) && count > 0)
    .map(([label]) => Number(label))
    .sort((a, b) => a - b);
  const surfaceLabels = [...new Set(surfaceTriangleLabels.map(Number).filter(label => Number.isFinite(label) && label !== 0))]
    .sort((a, b) => a - b);
  const surfaceSet = new Set(surfaceLabels);
  return Object.freeze({
    volumeLabelCount: volumeLabels.length,
    surfaceLabelCount: surfaceLabels.length,
    missingLabels: Object.freeze(volumeLabels.filter(label => !surfaceSet.has(label))),
    volumeLabels: Object.freeze(volumeLabels),
    surfaceLabels: Object.freeze(surfaceLabels)
  });
}
