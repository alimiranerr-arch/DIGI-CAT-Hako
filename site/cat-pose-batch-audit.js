// Structural audit for CatPoseBrainBridge.ingestPoseRecords() reports.
// This checks report consistency only; it does not validate pose labels or biology.
export function auditPoseBatchReport(report) {
  const issues=[];
  const isInt=n=>Number.isInteger(n)&&n>=0;
  if(!report||typeof report!=="object"||Array.isArray(report))
    return {schema:"digicat-pose-batch-audit-1.0",valid:false,issues:["invalid-report"]};
  const results=report.results;
  if(!Array.isArray(results)) {
    issues.push("missing-results");
    return {schema:"digicat-pose-batch-audit-1.0",valid:false,issues};
  }
  const total=results.length;
  const accepted=results.filter(r=>r&&r.available===true);
  const rejected=results.filter(r=>r&&r.available===false);
  const validMotion=accepted.filter(r=>r.validMotion===true);
  if(!isInt(report.total)||report.total!==total) issues.push("total-mismatch");
  if(!isInt(report.accepted)||report.accepted!==accepted.length) issues.push("accepted-mismatch");
  if(!isInt(report.rejected)||report.rejected!==rejected.length) issues.push("rejected-mismatch");
  if(!isInt(report.validMotion)||report.validMotion!==validMotion.length) issues.push("valid-motion-mismatch");
  if(accepted.length+rejected.length!==total) issues.push("invalid-result-status");
  const acceptedIdentityKeys=accepted
    .filter(r=>typeof r.recordId==="string"&&r.recordId.trim()&&typeof r.subjectId==="string"&&r.subjectId.trim())
    .map(r=>JSON.stringify([r.recordId,r.subjectId]));
  if(new Set(acceptedIdentityKeys).size!==acceptedIdentityKeys.length)
    issues.push("duplicate-accepted-record-subject-pair");
  const subjects=[...new Set(results.map(r=>String(r?.subjectId??"unknown")))].sort();
  if(!Array.isArray(report.subjects)||JSON.stringify(report.subjects)!==JSON.stringify(subjects))
    issues.push("subject-summary-mismatch");
  for(let i=0;i<results.length;i++) {
    const r=results[i];
    if(!r||typeof r!=="object"||typeof r.available!=="boolean") {
      issues.push("invalid-result-entry");
      break;
    }
    if(r.available===true && (typeof r.recordId!=="string"||r.recordId.trim().length===0))
      issues.push("accepted-record-id-missing");
    if(r.available===true && (typeof r.subjectId!=="string"||
      !Number.isFinite(r.visualIntensity)||r.visualIntensity<0||r.visualIntensity>1))
      issues.push("invalid-accepted-result");
    if(r.available===false && typeof r.reason!=="string")
      issues.push("rejection-reason-missing");
  }
  return {schema:"digicat-pose-batch-audit-1.0",valid:issues.length===0,
    total,accepted:accepted.length,rejected:rejected.length,validMotion:validMotion.length,
    subjectCount:subjects.length,issues};
}
