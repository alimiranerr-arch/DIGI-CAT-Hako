// Exportable snapshots for the pose bridge's bounded source-record history.
// These snapshots describe software bookkeeping only, not animal behavior or biology.
export const CAT_POSE_SOURCE_HISTORY_SNAPSHOT_SCHEMA="digicat-pose-source-history-snapshot-1.0";
export const CAT_POSE_SOURCE_HISTORY_REPORT_SCHEMA="digicat-pose-source-history-report-1.0";

function canonicalUtc(value) {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const time=Date.parse(value);
  return Number.isFinite(time)&&new Date(time).toISOString()===value;
}
function validId(value) {
  return typeof value==="string"&&value.trim().length>0;
}
function snapshotFingerprint(payload) {
  // FNV-1a is a lightweight accidental-change check, not a cryptographic signature.
  const source=JSON.stringify(payload);
  let hash=0x811c9dc5;
  for(let i=0;i<source.length;i++) hash=Math.imul(hash^source.charCodeAt(i),0x01000193)>>>0;
  return hash.toString(16).padStart(8,"0");
}
function validateReport(report) {
  if(!report||typeof report!=="object"||report.schema!==CAT_POSE_SOURCE_HISTORY_REPORT_SCHEMA)
    throw new TypeError("A supported source history report is required");
  const integerFields=["limit","trackedRecords","subjectCount","queuedEntries","evictions"];
  for(const field of integerFields) {
    if(!Number.isSafeInteger(report[field])||report[field]<0)
      throw new TypeError("Invalid source history report field: "+field);
  }
  if(report.limit<1||report.trackedRecords>report.limit||report.subjectCount>report.trackedRecords
    ||report.queuedEntries<report.trackedRecords)
    throw new RangeError("Source history report counters are inconsistent");
  const utilization=report.trackedRecords/report.limit;
  if(typeof report.utilization!=="number"||Math.abs(report.utilization-utilization)>1e-12
    ||report.withinLimit!==true||report.consistent!==true||!Array.isArray(report.issues)||report.issues.length!==0)
    throw new TypeError("Source history report has failed integrity checks");
  return {
    schema:CAT_POSE_SOURCE_HISTORY_REPORT_SCHEMA,
    limit:report.limit,
    trackedRecords:report.trackedRecords,
    subjectCount:report.subjectCount,
    queuedEntries:report.queuedEntries,
    evictions:report.evictions,
    utilization:report.utilization,
    withinLimit:report.withinLimit,
    consistent:report.consistent,
    issues:[]
  };
}
export function createCatPoseSourceHistorySnapshot(report,{snapshotId,capturedAt}={}) {
  if(!validId(snapshotId)) throw new TypeError("snapshotId must be a non-empty string");
  if(!canonicalUtc(capturedAt)) throw new TypeError("capturedAt must be a canonical ISO 8601 UTC timestamp");
  const payload={
    schema:CAT_POSE_SOURCE_HISTORY_SNAPSHOT_SCHEMA,
    snapshotId:snapshotId.trim(),
    capturedAt,
    report:validateReport(report)
  };
  const snapshot={...payload,fingerprint:snapshotFingerprint(payload)};
  return Object.freeze({...snapshot,report:Object.freeze({...snapshot.report,issues:Object.freeze([])})});
}
export function auditCatPoseSourceHistorySnapshot(snapshot) {
  const errors=[];
  if(!snapshot||typeof snapshot!=="object") return {valid:false,errors:["invalid-snapshot"]};
  if(snapshot.schema!==CAT_POSE_SOURCE_HISTORY_SNAPSHOT_SCHEMA) errors.push("unsupported-schema");
  if(!validId(snapshot.snapshotId)) errors.push("invalid-snapshot-id");
  if(!canonicalUtc(snapshot.capturedAt)) errors.push("invalid-captured-at");
  try {
    const normalized=validateReport(snapshot.report);
    if(JSON.stringify(normalized)!==JSON.stringify(snapshot.report)) errors.push("report-content-mismatch");
    const payload={schema:snapshot.schema,snapshotId:snapshot.snapshotId,capturedAt:snapshot.capturedAt,report:normalized};
    if(typeof snapshot.fingerprint!=="string"||snapshot.fingerprint!==snapshotFingerprint(payload))
      errors.push("fingerprint-mismatch");
  } catch(error) {
    errors.push("invalid-report");
  }
  return Object.freeze({valid:errors.length===0,errors:Object.freeze(errors)});
}
export function exportCatPoseSourceHistorySnapshot(snapshot,{space=2}={}) {
  const audit=auditCatPoseSourceHistorySnapshot(snapshot);
  if(!audit.valid) throw new TypeError("Cannot export an invalid source history snapshot: "+audit.errors.join(","));
  if(!Number.isInteger(space)||space<0||space>10) throw new RangeError("space must be an integer from 0 to 10");
  return JSON.stringify(snapshot,null,space);
}
export function compareCatPoseSourceHistorySnapshots(earlier,later) {
  const earlierAudit=auditCatPoseSourceHistorySnapshot(earlier);
  const laterAudit=auditCatPoseSourceHistorySnapshot(later);
  const errors=[];
  if(!earlierAudit.valid) errors.push("invalid-earlier-snapshot");
  if(!laterAudit.valid) errors.push("invalid-later-snapshot");
  if(errors.length) return Object.freeze({schema:"digicat-pose-source-history-comparison-1.0",comparable:false,errors:Object.freeze(errors)});
  if(earlier.snapshotId===later.snapshotId) errors.push("duplicate-snapshot-id");
  if(earlier.capturedAt>=later.capturedAt) errors.push("timestamps-not-increasing");
  if(earlier.report.limit!==later.report.limit) errors.push("different-history-limits");
  if(errors.length) return Object.freeze({schema:"digicat-pose-source-history-comparison-1.0",comparable:false,errors:Object.freeze(errors)});
  const fields=["trackedRecords","subjectCount","queuedEntries","evictions"];
  const deltas=Object.fromEntries(fields.map(field=>[field,later.report[field]-earlier.report[field]]));
  return Object.freeze({
    schema:"digicat-pose-source-history-comparison-1.0",
    comparable:true,
    earlierSnapshotId:earlier.snapshotId,
    laterSnapshotId:later.snapshotId,
    limit:earlier.report.limit,
    deltas:Object.freeze(deltas),
    utilizationDelta:later.report.utilization-earlier.report.utilization
  });
}
