import test from "node:test";
import assert from "node:assert/strict";
import { buildCatlasRegionMetrics, formatCatlasRegionMetrics } from "./cat-atlas-region-metrics.js";

const crosswalk = [
  "source_region_number,source_label,source_lobe_parcellation,catlas_voxel_value",
  "1,HippB,Subcortical,1",
  "2,ICB,Subcortical,2"
].join("\\n");
const metrics = [
  "region_number,label,lobe_parcellation,betweenness_centrality,degree,participation_coefficient,clustering_coefficient",
  "1,HippB,Subcortical,0,150,0.64,0.88",
  "2,ICB,Subcortical,998,146,0.45,0.24"
].join("\\n");

test("maps source node metrics to CATLAS voxel identifiers", () => {
  const map = buildCatlasRegionMetrics(crosswalk, metrics, 2);
  assert.equal(map.get(1).sourceLabel, "HippB");
  assert.equal(map.get(2).betweennessCentrality, 998);
});

test("rejects crosswalk label mismatch", () => {
  assert.throws(() => buildCatlasRegionMetrics(crosswalk.replace("HippB", "Wrong"), metrics), /etiketi uyuşmuyor/);
});

test("rejects duplicate voxel identifiers", () => {
  assert.throws(() => buildCatlasRegionMetrics(crosswalk.replace("2,ICB,Subcortical,2", "2,ICB,Subcortical,1"), metrics), /yinelenmiş/);
});

test("rejects incomplete 151-row datasets", () => {
  assert.throws(() => buildCatlasRegionMetrics(crosswalk, metrics, 2), /151/);
});

test("formats metrics with explicit scientific caveat", () => {
  const map = new Map([[1, {sourceLabel:"HippB",sourceRegionNumber:1,lobeParcellation:"Subcortical",betweennessCentrality:0,degree:150,participationCoefficient:0.64,clusteringCoefficient:0.88}]]);
  const output = formatCatlasRegionMetrics(map.get(1));
  assert.match(output, /sinaptik ağırlık/);
});
