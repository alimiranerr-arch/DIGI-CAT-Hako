import test from "node:test";
import assert from "node:assert/strict";
import { summarizeCatlasSurfaceCoverage } from "./cat-atlas-coverage.js";

test("reports labels present in the full volume but absent from sampled surface", () => {
  const result = summarizeCatlasSurfaceCoverage(new Map([[1,20],[2,5],[3,1],[0,10]]), [1,1,2,2]);
  assert.equal(result.volumeLabelCount, 3);
  assert.equal(result.surfaceLabelCount, 2);
  assert.deepEqual(result.missingLabels, [3]);
});

test("ignores invalid and empty voxel labels and deduplicates surface triangles", () => {
  const result = summarizeCatlasSurfaceCoverage(new Map([[4,2],["bad",3],[5,0],[0,9]]), [4,4,4,NaN,0]);
  assert.deepEqual(result.volumeLabels, [4]);
  assert.deepEqual(result.surfaceLabels, [4]);
  assert.deepEqual(result.missingLabels, []);
});
