// Abstract gravity, center-of-mass, and support stability estimator.
// Produces normalized simulation cues; it is not a rigid-body physics solver.
const clamp=(v,min=0,max=1)=>{
  const n=Number(v);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const signed=(v)=>clamp(v,-1,1);
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));

export class GravityBalanceSystem {
  constructor({gravity=1, responseRate=5, tiltLimit=0.7, angularLimit=0.8}={}) {
    this.gravity=clamp(gravity,0,2);
    this.responseRate=clamp(responseRate,0,20);
    this.tiltLimit=clamp(tiltLimit,0.05,1);
    this.angularLimit=clamp(angularLimit,0.05,1);
    this.state={stability:1,tilt:0,angularMotion:0,centerOfMassX:0,centerOfMassZ:0,supportMargin:1,correctionX:0,correctionZ:0,recovery:0,gravity:this.gravity,status:"stable"};
  }

  update(input={},dt=0) {
    const t=clamp(dt,0,0.05);
    const tiltX=signed(input.tiltX??input.bodyTilt??0);
    const tiltZ=signed(input.tiltZ??0);
    const angularMotion=clamp(input.angularMotion);
    const comX=signed(input.centerOfMassX??0);
    const comZ=signed(input.centerOfMassZ??0);
    const support=clamp(input.supportMargin??1);
    const contact=clamp(input.contactConfidence??1);
    const tilt=Math.min(1,Math.hypot(tiltX,tiltZ));
    const angularRisk=clamp(angularMotion/this.angularLimit);
    const tiltRisk=clamp(tilt/this.tiltLimit);
    const supportRisk=1-support;
    const contactRisk=1-contact;
    const risk=clamp(tiltRisk*.38+angularRisk*.22+supportRisk*.28+contactRisk*.12);
    const targetStability=1-risk;
    const recoveryTarget=clamp((risk-.28)/.72);
    const rate=this.responseRate*t;
    this.state.stability=clamp(smooth(this.state.stability,targetStability,rate));
    this.state.tilt=clamp(smooth(this.state.tilt,tilt,rate));
    this.state.angularMotion=clamp(smooth(this.state.angularMotion,angularMotion,rate));
    this.state.centerOfMassX=signed(smooth(this.state.centerOfMassX,comX,rate));
    this.state.centerOfMassZ=signed(smooth(this.state.centerOfMassZ,comZ,rate));
    this.state.supportMargin=clamp(smooth(this.state.supportMargin,support,rate));
    this.state.correctionX=signed(-this.state.centerOfMassX*.55-tiltX*.35);
    this.state.correctionZ=signed(-this.state.centerOfMassZ*.55-tiltZ*.35);
    this.state.recovery=clamp(smooth(this.state.recovery,recoveryTarget,rate));
    this.state.gravity=this.gravity;
    this.state.status=this.state.stability<.35?"recovering":this.state.stability<.7?"cautious":"stable";
    return this.snapshot();
  }

  reset() {
    this.state={stability:1,tilt:0,angularMotion:0,centerOfMassX:0,centerOfMassZ:0,supportMargin:1,correctionX:0,correctionZ:0,recovery:0,gravity:this.gravity,status:"stable"};
    return this.snapshot();
  }

  snapshot() { return Object.freeze({...this.state}); }
}
