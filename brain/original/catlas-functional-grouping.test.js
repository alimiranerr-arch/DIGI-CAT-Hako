import test from "node:test";
import assert from "node:assert/strict";
import { CATLAS_FUNCTIONAL_GROUPING, getCatlasGroupingForSoftwareRegion } from "./catlas-functional-grouping.js";
import { CATLAS_LABEL_ATLAS } from "./catlas-label-atlas.js";

test("functional groupings resolve only to exact CATLAS label-table rows",()=>{
  assert.equal(CATLAS_FUNCTIONAL_GROUPING.species,"Felis catus");
  assert.equal(CATLAS_FUNCTIONAL_GROUPING.status,"conservative_anatomical_label_grouping");
  const seen=new Set();
  for(const group of CATLAS_FUNCTIONAL_GROUPING.groups){
    assert.equal(group.mappingType,"coarse_label_grouping");
    assert.equal(group.evidenceStatus,"atlas_label_semantics_only");
    assert.equal(group.functionalValidation,"not_performed");
    assert.ok(group.parcels.length>0,group.softwareRegion);
    for(const parcel of group.parcels){
      assert.equal(CATLAS_LABEL_ATLAS.rows[parcel.voxelValue-1].label,parcel.label);
      assert.equal(CATLAS_LABEL_ATLAS.rows[parcel.voxelValue-1].hemisphere,parcel.hemisphere);
      assert.ok(!seen.has(parcel.voxelValue),`duplicate voxel ${parcel.voxelValue}`);
      seen.add(parcel.voxelValue);
    }
  }
});

test("unsupported software regions remain explicitly unmapped",()=>{
  for(const region of ["amygdala","hypothalamus","olfactory_bulb","brainstem","thalamus","sleep_system"]){
    assert.equal(getCatlasGroupingForSoftwareRegion(region),null);
  }
  assert.equal(getCatlasGroupingForSoftwareRegion("visual_cortex").parcels.length,6);
});
