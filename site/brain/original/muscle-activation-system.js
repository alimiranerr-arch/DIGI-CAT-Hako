// Abstract muscle-group activation planner for simulation control.
// Values are normalized activation intents, not measured muscle forces or anatomy.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const signed=(value)=>{\n  const n=Number(value);\n  return Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;\n};\nconst CHANNELS=Object.freeze([
  "axialFlexor","axialExtensor",
  "forelimbFlexor","forelimbExtensor",
  "hindlimbFlexor","hindlimbExtensor",
  "headStabilizer","tailStabilizer"
]);

export class MuscleActivationSystem {
  constructor({activationRate=3,coactivation=0.12}={}) {
    this.activationRate=clamp(activationRate,0,12);
    this.baseCoactivation=clamp(coactivation,0,0.5);
    this.state=Object.fromEntries(CHANNELS.map(name=>[name,0]));
  }

  update(input={},dt=0) {
    const t=clamp(dt,0,0.05);
    const joints=input.jointIntent||{};
    const balance=clamp(input.balance,0,1);
    const urgency=clamp(input.urgency,0,1);
    const recovery=clamp(input.recovery,0,1);
    const gaitActive=input.gait!=="idle";
    const stabilize=clamp(this.baseCoactivation+(1-balance)*0.28+urgency*0.12+recovery*0.18,0,0.65);
    const pair=(value)=> {
      const v=signed(value);
      return [Math.max(0,v),Math.max(0,-v)];
    };
    const [axialFlex,axialExtend]=pair(joints.spineFlex);
    const [frontFlex,frontExtend]=pair(joints.forelimbDrive);
    const [hindFlex,hindExtend]=pair(joints.hindlimbDrive);
    const desired={
      axialFlexor:clamp(axialFlex*(gaitActive?1:0)+stabilize),
      axialExtensor:clamp(axialExtend*(gaitActive?1:0)+stabilize),
      forelimbFlexor:clamp(frontFlex*(gaitActive?1:0)+stabilize),
      forelimbExtensor:clamp(frontExtend*(gaitActive?1:0)+stabilize),
      hindlimbFlexor:clamp(hindFlex*(gaitActive?1:0)+stabilize),
      hindlimbExtensor:clamp(hindExtend*(gaitActive?1:0)+stabilize),
      headStabilizer:clamp(Math.abs(signed(joints.headPitch))*0.45+stabilize),
      tailStabilizer:clamp(Math.abs(signed(joints.tailCounterbalance))*0.65+stabilize)
    };
    const maxDelta=this.activationRate*t;
    for(const name of CHANNELS){
      const delta=desired[name]-this.state[name];
      this.state[name]=clamp(this.state[name]+Math.max(-maxDelta,Math.min(maxDelta,delta)));
    }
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
