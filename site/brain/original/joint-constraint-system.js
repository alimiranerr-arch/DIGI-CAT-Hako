// Bounded semantic joint-group intent planner.
// Outputs are normalized controls, not anatomical angles or direct bone transforms.
const clamp=(value,min=-1,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):0;
};
const smooth=(current,target,maxDelta)=>current+clamp(target-current,-maxDelta,maxDelta);

const CHANNELS=Object.freeze(["spineFlex","forelimbDrive","hindlimbDrive","headPitch","tailCounterbalance"]);

export class JointConstraintSystem {
  constructor({maxRate=2.5,limits={}}={}) {
    this.maxRate=clamp(maxRate,0,10);
    this.limits={};
    for(const name of CHANNELS){
      const pair=limits[name];
      const min=Array.isArray(pair)?clamp(pair[0]):-1;
      const max=Array.isArray(pair)?clamp(pair[1]):1;
      this.limits[name]={min:Math.min(min,max),max:Math.max(min,max)};
    }
    this.state=Object.fromEntries(CHANNELS.map(name=>[name,0]));
  }

  update(command={},dt=0) {
    const t=clamp(dt,0,0.05);
    const locomotion=command.locomotion||{};
    const phase=clamp(locomotion.gaitPhase,0,1);
    const stride=clamp(locomotion.stride,0,0.72)/0.72;
    const speed=clamp(locomotion.speed,0,1);
    const balance=clamp(command.balance,0,1);
    const turn=clamp(locomotion.turn,-Math.PI,Math.PI)/Math.PI;
    const balanceCorrectionX=clamp(command.balanceCorrectionX,-1,1);
    const balanceCorrectionZ=clamp(command.balanceCorrectionZ,-1,1);
    const urgency=clamp(command.urgency,0,1);
    const active=locomotion.gait!=="idle" && speed>0.01;
    const wave=Math.sin(phase*Math.PI*2);
    const posture=command.posture;

    const desired={
      // Small semantic posture biases; axis/sign calibration remains rig-specific.
      spineFlex:clamp((active?wave*stride*0.55:0)+balanceCorrectionZ*0.12),
      forelimbDrive:clamp((active?wave*stride:0)+balanceCorrectionZ*0.08),
      hindlimbDrive:clamp((active?-wave*stride:0)-balanceCorrectionZ*0.08),
      headPitch:clamp((posture==="lower-head"?0.35:posture==="resting"?0.12:0)+balanceCorrectionZ*0.06),
      tailCounterbalance:clamp(-turn*0.55+(1-balance)*0.35-urgency*0.1+balanceCorrectionX*0.16)
    };
    const next={};
    for(const name of CHANNELS){
      const limit=this.limits[name];
      const target=Math.max(limit.min,Math.min(limit.max,clamp(desired[name])));
      next[name]=Math.max(limit.min,Math.min(limit.max,
        smooth(this.state[name],target,this.maxRate*t)));
    }
    this.state=next;
    return this.snapshot();
  }

  neutral() {
    this.state=Object.fromEntries(CHANNELS.map(name=>[name,0]));
    return this.snapshot();
  }

  snapshot() {
    return Object.freeze({...this.state});
  }
}
