import { findCatlasLabels } from "./catlas-label-atlas.js";

// Conservative grouping of named CATLAS parcels into DIGI-CAT's coarse software channels.
// This is an atlas-label correspondence, NOT a validated functional-connectivity map.
const GROUPS = [
  { softwareRegion:"visual_cortex", labels:["17","18","19"], basis:"visual cortical area labels in the feline CATLAS table" },
  { softwareRegion:"auditory_cortex", labels:["A1","A2","AAF","PAF","vPAF"], basis:"auditory cortical area labels in the feline CATLAS table" },
  { softwareRegion:"somatosensory_cortex", labels:["1","2","3a","3b","S2","S2m","S3","S4","S5"], basis:"somatosensory cortical area labels in the feline CATLAS table" },
  { softwareRegion:"prefrontal_cortex", labels:["PFdl","PFdm","PFv"], basis:"prefrontal cortical parcel labels in the feline CATLAS table" },
  { softwareRegion:"motor_cortex", labels:["4Delta","4fu","4Gamma","4sfu","6aAlpha","6aBeta","6aGamma","6iffu"], basis:"motor/premotor parcel labels in the feline CATLAS table" },
  { softwareRegion:"hippocampus", labels:["Hipp"], basis:"explicit hippocampus label in the CATLAS table" },
  { softwareRegion:"cerebellum", labels:["Cbm"], basis:"explicit cerebellum label in the CATLAS table" }
];

export const CATLAS_FUNCTIONAL_GROUPING = Object.freeze({
  schemaVersion:"digicat-catlas-functional-grouping-1.0",
  species:"Felis catus",
  status:"conservative_anatomical_label_grouping",
  source:{
    atlas:"CerebralSystemsLab/CATLAS",
    labelTable:"CATLAS.txt",
    repository:"https://github.com/CerebralSystemsLab/CATLAS",
    volume:"CATLAS.nii"
  },
  limits:Object.freeze([
    "Grouping uses atlas parcel names only; it does not establish causal signal flow.",
    "A software channel may summarize multiple parcels and is not a one-to-one biological region.",
    "No parcel-level functional validation or connectivity validation is claimed.",
    "Regions absent from this limited CATLAS label table remain unmapped."
  ]),
  groups:Object.freeze(GROUPS.map(group=>Object.freeze({
    ...group,
    mappingType:"coarse_label_grouping",
    evidenceStatus:"atlas_label_semantics_only",
    functionalValidation:"not_performed",
    parcels:Object.freeze(group.labels.flatMap(label=>findCatlasLabels(label))
      .map(row=>Object.freeze({label:row.label,hemisphere:row.hemisphere,voxelValue:row.voxelValue})))
  })))
});

export function getCatlasGroupingForSoftwareRegion(regionId) {
  return CATLAS_FUNCTIONAL_GROUPING.groups.find(group=>group.softwareRegion===regionId) || null;
}
