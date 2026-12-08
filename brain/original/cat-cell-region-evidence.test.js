import test from "node:test";
import assert from "node:assert/strict";
import { FELINE_CELL_REGION_EVIDENCE, SIMULATOR_CELL_CLASS_ASSIGNMENTS, auditFelineCellRegionEvidence, getFelineCellEvidenceForRegion } from "./cat-cell-region-evidence.js";

test("region-specific firing evidence agrees with the cited feline reference",()=>{
 const result=auditFelineCellRegionEvidence();
 assert.equal(result.valid,true,result.errors.join("; "));
 assert.equal(result.checkedRecords,9);
 assert.ok(result.mappedRegions.includes("primary_visual_cortex"));
 assert.ok(result.mappedRegions.includes("association_cortex"));
 assert.ok(result.mappedRegions.includes("motor_cortex"));
});

test("queries return only records for the requested region",()=>{
 const records=getFelineCellEvidenceForRegion("primary_visual_cortex");
 assert.ok(records.length>0);
 assert.ok(records.every(record=>record.region==="primary_visual_cortex"));
});

test("no unsupported region or source can be introduced",()=>{
 const bad=[
  {...FELINE_CELL_REGION_EVIDENCE[0],id:"bad-region",region:"thalamus"},
  {...FELINE_CELL_REGION_EVIDENCE[1],id:"bad-source",sourceIds:["unknown"]}
 ];
 const result=auditFelineCellRegionEvidence(bad);
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(error=>error.includes("not listed as observed")));
 assert.ok(result.errors.some(error=>error.includes("unknown source")));
});

test("simulator roles remain unassigned to biological firing classes",()=>{
 const bad={...SIMULATOR_CELL_CLASS_ASSIGNMENTS,interneuron:{assignedFiringClass:"fast_spiking",evidenceStatus:"directly_supported",reason:"assumed"}};
 const result=auditFelineCellRegionEvidence(FELINE_CELL_REGION_EVIDENCE,undefined,bad);
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(error=>error.includes("must remain explicitly unassigned")));
});

test("duplicate record identifiers are rejected",()=>{
 const result=auditFelineCellRegionEvidence([FELINE_CELL_REGION_EVIDENCE[0],{...FELINE_CELL_REGION_EVIDENCE[1],id:FELINE_CELL_REGION_EVIDENCE[0].id}]);
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(error=>error.includes("duplicate evidence record id")));
});
