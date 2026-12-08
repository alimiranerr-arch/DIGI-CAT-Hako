// Observational 2D pose -> visual sensory input bridge.
// This does not infer intent/emotion and does not write motor commands.
function validCenter(point) {
  return point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))
    ? {x:Number(point.x),y:Number(point.y)} : null;
}
function normalizedCenter(point) {
  const center=validCenter(point);
  return center&&center.x>=0&&center.x<=1&&center.y>=0&&center.y<=1?center:null;
}
function midpoint(a,b) {
  return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;
}
export class CatPoseBrainBridge {
  constructor(brain,{gain=1,maxGapSeconds=2,maxTrackedSourceRecords=10000}={}) {
    if(!brain||typeof brain.stimulate!=="function") throw new TypeError("A brain with stimulate(kind,intensity) is required");
    if(!Number.isSafeInteger(maxTrackedSourceRecords)||maxTrackedSourceRecords<1||maxTrackedSourceRecords>100000)
      throw new RangeError("maxTrackedSourceRecords must be an integer from 1 to 100000");
    this.brain=brain;
    this.gain=Math.max(0,Math.min(4,Number(gain)||0));
    this.maxGapSeconds=Math.max(.01,Number(maxGapSeconds)||2);
    this.maxTrackedSourceRecords=maxTrackedSourceRecords;
    this.previousBySubject=new Map();
    this.seenSourceRecordsBySubject=new Map();
    this.sourceRecordOrder=[];
    this.sourceRecordOrderHead=0;
    this.trackedSourceRecordCount=0;
    this.sourceRecordEvictions=0;
    this.samples=0;
    this.rejectedOutOfOrder=0;
  }
  rememberSourceRecord(subjectId,recordId) {
    let records=this.seenSourceRecordsBySubject.get(subjectId);
    if(!records) { records=new Map();this.seenSourceRecordsBySubject.set(subjectId,records); }
    const token=Symbol("source-record");
    records.set(recordId,token);
    this.sourceRecordOrder.push({subjectId,recordId,token});
    this.trackedSourceRecordCount++;
    while(this.trackedSourceRecordCount>this.maxTrackedSourceRecords) {
      const oldest=this.sourceRecordOrder[this.sourceRecordOrderHead++];
      const current=this.seenSourceRecordsBySubject.get(oldest.subjectId);
      if(current?.get(oldest.recordId)===oldest.token) {
        current.delete(oldest.recordId);
        this.trackedSourceRecordCount--;
        this.sourceRecordEvictions++;
        if(current.size===0) this.seenSourceRecordsBySubject.delete(oldest.subjectId);
      }
    }
    this.compactSourceRecordOrder();
  }
  compactSourceRecordOrder() {
    if(this.sourceRecordOrderHead>1024&&this.sourceRecordOrderHead*2>=this.sourceRecordOrder.length) {
      this.sourceRecordOrder=this.sourceRecordOrder.slice(this.sourceRecordOrderHead);
      this.sourceRecordOrderHead=0;
    }
  }
  getSourceRecordHistoryReport() {
    let countedRecords=0,liveQueueEntries=0;
    for(const records of this.seenSourceRecordsBySubject.values()) countedRecords+=records.size;
    for(let i=this.sourceRecordOrderHead;i<this.sourceRecordOrder.length;i++) {
      const entry=this.sourceRecordOrder[i];
      if(this.seenSourceRecordsBySubject.get(entry.subjectId)?.get(entry.recordId)===entry.token)
        liveQueueEntries++;
    }
    const issues=[];
    if(this.trackedSourceRecordCount>this.maxTrackedSourceRecords) issues.push("tracked-count-exceeds-limit");
    if(countedRecords!==this.trackedSourceRecordCount) issues.push("subject-map-count-mismatch");
    if(liveQueueEntries!==this.trackedSourceRecordCount) issues.push("queue-map-count-mismatch");
    if(this.sourceRecordOrder.length-this.sourceRecordOrderHead>this.maxTrackedSourceRecords*2+1024)
      issues.push("queue-storage-exceeds-expected-bound");
    return Object.freeze({
      schema:"digicat-pose-source-history-report-1.0",
      limit:this.maxTrackedSourceRecords,
      trackedRecords:this.trackedSourceRecordCount,
      subjectCount:this.seenSourceRecordsBySubject.size,
      queuedEntries:this.sourceRecordOrder.length-this.sourceRecordOrderHead,
      evictions:this.sourceRecordEvictions,
      utilization:this.trackedSourceRecordCount/this.maxTrackedSourceRecords,
      withinLimit:this.trackedSourceRecordCount<=this.maxTrackedSourceRecords,
      consistent:issues.length===0,
      issues:Object.freeze(issues)
    });
  }
  // Accepts one normalized record emitted by tools/convert_crcd_pose.py.
  ingestPoseRecord(record) {
    const subject=String(record?.subject_id??"unknown");
    if(record?.coordinate_system!=="image-normalized-0-to-1")
      return {available:false,reason:"unsupported-coordinate-system",subjectId:subject};
    const features=record?.features??{};
    const rawShoulder=features.shoulder_center;
    const rawHip=features.hip_center;
    const shoulder=normalizedCenter(rawShoulder);
    const hip=normalizedCenter(rawHip);
    const invalidLandmark=(rawShoulder!==null&&rawShoulder!==undefined&&!shoulder)
      ||(rawHip!==null&&rawHip!==undefined&&!hip);
    if(invalidLandmark)
      return {available:false,reason:"invalid-normalized-coordinate",subjectId:subject};
    const center=midpoint(shoulder,hip)??shoulder??hip;
    if(!center)
      return {available:false,reason:"missing-body-landmarks",subjectId:subject};
    const confidence=Number(features.mean_visible_confidence);
    if(!Number.isFinite(confidence)||confidence<0||confidence>1)
      return {available:false,reason:"invalid-pose-confidence",subjectId:subject};
    return this.ingest({subject_id:subject,timestamp_seconds:record.timestamp_seconds,
      center,confidence,record_id:record.record_id});
  }
  // Process a converter batch in its supplied order; each record keeps its own result.
  ingestPoseRecords(records) {
    if(!Array.isArray(records))
      throw new TypeError("Pose batch must be an array");
    const results=records.map(record=>{
      const recordId=String(record?.record_id??"").trim();
      const subjectId=String(record?.subject_id??"").trim();
      const hasIdentity=recordId.length>0&&subjectId.length>0;
      const seenForSubject=hasIdentity?this.seenSourceRecordsBySubject.get(subjectId):null;
      if(seenForSubject?.has(recordId))
        return {available:false,reason:"duplicate-source-record-subject",subjectId,recordId};
      const result=this.ingestPoseRecord(record);
      // Only successful records reserve their identity across subsequent batches.
      if(result.available&&hasIdentity) this.rememberSourceRecord(subjectId,recordId);
      return result;
    });
    const accepted=results.filter(result=>result.available);
    const rejected=results.filter(result=>!result.available);
    return {
      total:results.length,
      accepted:accepted.length,
      rejected:rejected.length,
      validMotion:accepted.filter(result=>result.validMotion).length,
      subjects:[...new Set(results.map(result=>result.subjectId))].sort(),
      results
    };
  }
  ingest(record) {
    const subject=String(record?.subject_id??"unknown");
    const time=Number(record?.timestamp_seconds);
    const center=validCenter(record?.center);
    const confidence=record?.confidence===undefined?1:Number(record.confidence);
    if(!Number.isFinite(time)||!center)
      return {available:false,reason:"missing-timestamp-or-center",subjectId:subject};
    if(!Number.isFinite(confidence)||confidence<0||confidence>1)
      return {available:false,reason:"invalid-confidence",subjectId:subject};
    const {x,y}=center;
    const previous=this.previousBySubject.get(subject);
    if(previous&&time<=previous.time) {
      this.rejectedOutOfOrder++;
      return {available:false,reason:"non-increasing-timestamp",subjectId:subject,
        lastAcceptedTimestamp:previous.time,rejectedOutOfOrder:this.rejectedOutOfOrder};
    }
    let speed=0,validMotion=false;
    if(previous) {
      const dt=time-previous.time;
      if(dt<=this.maxGapSeconds) {
        speed=Math.hypot(x-previous.x,y-previous.y)/dt;
        validMotion=Number.isFinite(speed);
      }
    }
    // A long gap starts a fresh baseline but is not interpreted as motion.
    this.previousBySubject.set(subject,{time,x,y});
    const intensity=Math.max(0,Math.min(1,(validMotion?speed:0)*this.gain*confidence));
    this.brain.stimulate("visual",intensity);
    this.samples++;
    return {available:true,subjectId:subject,validMotion,speed:validMotion?speed:null,
      confidence,visualIntensity:intensity,samples:this.samples,recordId:record?.record_id??null};
  }
  reset(subjectId) {
    if(subjectId===undefined) {
      this.previousBySubject.clear();this.seenSourceRecordsBySubject.clear();
      this.sourceRecordOrder=[];this.sourceRecordOrderHead=0;this.trackedSourceRecordCount=0;
      this.sourceRecordEvictions=0;
      this.samples=0;this.rejectedOutOfOrder=0;
    } else {
      const subject=String(subjectId);
      this.previousBySubject.delete(subject);
      const records=this.seenSourceRecordsBySubject.get(subject);
      if(records) this.trackedSourceRecordCount-=records.size;
      this.seenSourceRecordsBySubject.delete(subject);
      // Drop stale queue entries so repeated subject resets cannot grow the queue.
      this.sourceRecordOrder=this.sourceRecordOrder.slice(this.sourceRecordOrderHead)
        .filter(entry=>this.seenSourceRecordsBySubject.get(entry.subjectId)?.get(entry.recordId)===entry.token);
      this.sourceRecordOrderHead=0;
    }
  }
}
