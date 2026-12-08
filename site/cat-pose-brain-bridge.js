// Observational 2D pose -> visual sensory input bridge.
// This does not infer intent/emotion and does not write motor commands.
export class CatPoseBrainBridge {
  constructor(brain,{gain=1,maxGapSeconds=2}={}) {
    if(!brain||typeof brain.stimulate!=="function") throw new TypeError("A brain with stimulate(kind,intensity) is required");
    this.brain=brain;
    this.gain=Math.max(0,Math.min(4,Number(gain)||0));
    this.maxGapSeconds=Math.max(.01,Number(maxGapSeconds)||2);
    this.previousBySubject=new Map();
    this.samples=0;
    this.rejectedOutOfOrder=0;
  }
  ingest(record) {
    const subject=String(record?.subject_id??"unknown");
    const time=Number(record?.timestamp_seconds);
    const center=record?.center;
    if(!Number.isFinite(time)||!center||!Number.isFinite(Number(center.x))||!Number.isFinite(Number(center.y)))
      return {available:false,reason:"missing-timestamp-or-center",subjectId:subject};
    const x=Number(center.x),y=Number(center.y);
    const previous=this.previousBySubject.get(subject);
    // Do not let duplicate or older frames rewind a subject's temporal baseline.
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
    const intensity=Math.max(0,Math.min(1,(validMotion?speed:0)*this.gain));
    this.brain.stimulate("visual",intensity);
    this.samples++;
    return {available:true,subjectId:subject,validMotion,speed:validMotion?speed:null,
      visualIntensity:intensity,samples:this.samples};
  }
  reset(subjectId) {
    if(subjectId===undefined) {
      this.previousBySubject.clear();this.samples=0;this.rejectedOutOfOrder=0;
    } else this.previousBySubject.delete(String(subjectId));
  }
}
