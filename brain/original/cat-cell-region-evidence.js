// Etap 56: region-aware evidence links for feline cortical firing classes.
// Firing patterns are not equivalent to morphology, transmitter identity or census counts.
// Only areas explicitly listed by the existing feline literature reference are mapped.

import { FELINE_CORTICAL_FIRING_REFERENCE } from "./cat-feline-firing-reference.js";

export const FELINE_CELL_REGION_EVIDENCE = Object.freeze([
  Object.freeze({ id:"rs_primary_visual", cellClass:"regular_spiking", region:"primary_visual_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["12626627"]), scope:"Reported in the cited in-vivo cat primary visual cortex study." }),
  Object.freeze({ id:"rs_association", cellClass:"regular_spiking", region:"association_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["8395586"]), scope:"Reported in cat association cortical areas 5 and 7." }),
  Object.freeze({ id:"rs_motor", cellClass:"regular_spiking", region:"motor_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["8783228"]), scope:"Reported in the cited cat motor cortex study." }),
  Object.freeze({ id:"fs_primary_visual", cellClass:"fast_spiking", region:"primary_visual_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["12626627"]), scope:"Reported in the cited in-vivo cat primary visual cortex study." }),
  Object.freeze({ id:"fs_motor", cellClass:"fast_spiking", region:"motor_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["8783228"]), scope:"Reported in the cited cat motor cortex study." }),
  Object.freeze({ id:"ib_primary_visual", cellClass:"intrinsic_bursting", region:"primary_visual_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["12626627"]), scope:"Reported in the cited in-vivo cat primary visual cortex study." }),
  Object.freeze({ id:"ib_association", cellClass:"intrinsic_bursting", region:"association_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["8395586"]), scope:"Reported in cat association cortical areas 5 and 7." }),
  Object.freeze({ id:"ch_primary_visual", cellClass:"chattering", region:"primary_visual_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["12626627"]), scope:"Reported specifically for cat primary visual cortex; do not generalize to other regions." }),
  Object.freeze({ id:"narrow_spiking_pyramidal_motor", cellClass:"narrow_spiking_pyramidal", region:"motor_cortex", evidenceStatus:"direct_observation", sourceIds:Object.freeze(["8783228"]), scope:"Narrow-spiking pattern associated with large layer-V pyramidal cells in the cited study; spike width alone is not an interneuron identifier." })
]);

export const SIMULATOR_CELL_CLASS_ASSIGNMENTS = Object.freeze({
  pyramidal: Object.freeze({ assignedFiringClass:null, evidenceStatus:"not_assigned", reason:"The generic simulator pyramidal proxy is not layer- or region-specific." }),
  interneuron: Object.freeze({ assignedFiringClass:null, evidenceStatus:"not_assigned", reason:"The generic inhibitory proxy does not identify a feline fast-spiking or other interneuron subtype." }),
  relay: Object.freeze({ assignedFiringClass:null, evidenceStatus:"not_assigned", reason:"The relay role is a software abstraction without a matching region-specific feline firing-class calibration." }),
  motor: Object.freeze({ assignedFiringClass:null, evidenceStatus:"not_assigned", reason:"The motor/projection proxy is not a validated motor-cortex electrophysiological class." })
});

export function getFelineCellEvidenceForRegion(region, records=FELINE_CELL_REGION_EVIDENCE) {
  return records.filter(record=>record.region===region);
}

export function auditFelineCellRegionEvidence(records=FELINE_CELL_REGION_EVIDENCE, reference=FELINE_CORTICAL_FIRING_REFERENCE, assignments=SIMULATOR_CELL_CLASS_ASSIGNMENTS) {
  const errors=[];
  const warnings=[];
  if(!Array.isArray(records)) return {schema:"digicat-cell-region-evidence-audit-1.0",valid:false,errors:["records must be an array"],warnings,checkedRecords:0};
  const ids=new Set();
  for(const [index,record] of records.entries()){
    if(!record||typeof record!=="object"){errors.push("records["+index+"] must be an object");continue;}
    if(typeof record.id!=="string"||!record.id.trim()) errors.push("records["+index+"].id is required");
    else if(ids.has(record.id)) errors.push("duplicate evidence record id: "+record.id);
    else ids.add(record.id);
    const cellClass=reference?.classes?.[record.cellClass];
    if(!cellClass) errors.push("records["+index+"] references an unknown feline firing class");
    if(typeof record.region!=="string"||!record.region) errors.push("records["+index+"].region is required");
    else if(cellClass&&!cellClass.observedIn.includes(record.region)) errors.push("region is not listed as observed for "+record.cellClass+": "+record.region);
    if(record.evidenceStatus!=="direct_observation") errors.push("records["+index+"] must be marked direct_observation");
    if(!Array.isArray(record.sourceIds)||record.sourceIds.length===0) errors.push("records["+index+"] requires sourceIds");
    else for(const sourceId of record.sourceIds){
      if(!reference?.sources?.[sourceId]) errors.push("records["+index+"] references unknown source "+sourceId);
      else if(!cellClass?.sources?.includes(sourceId)) errors.push("source "+sourceId+" is not linked to firing class "+record.cellClass);
    }
    if(typeof record.scope!=="string"||!record.scope.trim()) errors.push("records["+index+"].scope is required");
  }
  for(const [type,assignment] of Object.entries(assignments||{})){
    if(!assignment||assignment.assignedFiringClass!==null||assignment.evidenceStatus!=="not_assigned"){
      errors.push("simulator role "+type+" must remain explicitly unassigned without calibration evidence");
    }
    if(typeof assignment?.reason!=="string"||!assignment.reason.trim()) errors.push("simulator role "+type+" requires an explanation");
  }
  if(Object.keys(assignments||{}).length===0) warnings.push("No simulator cell-role assignments were supplied.");
  return {
    schema:"digicat-cell-region-evidence-audit-1.0",
    valid:errors.length===0,
    errors,
    warnings,
    checkedRecords:records.length,
    mappedFiringClasses:[...new Set(records.map(record=>record?.cellClass).filter(Boolean))],
    mappedRegions:[...new Set(records.map(record=>record?.region).filter(Boolean))],
    simulatorRolesKeptUnassigned:Object.keys(assignments||{}).length,
    calibrationStatus:"reference_only_not_parameter_fitted",
    biologicalValidation:"reference_integrity_only",
    note:"A passing audit checks consistency with the curated feline firing reference; it does not establish prevalence, cell counts or simulator fidelity."
  };
}
