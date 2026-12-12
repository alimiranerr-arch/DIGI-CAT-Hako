// DIGI-CAT vestibular prototype.
// Consumes normalized inertial/orientation metadata from an external sensor or simulator.
// It is not a biological inner-ear model and does not read a real IMU.
const clamp=(v,min=-1,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):0;};
const smooth=(a,b,k)=>a+(b-a)*k;
const empty=()=>({orientationConfidence:0,headPitch:0,headRoll:0,headYaw:0,angularMotion:0,linearMotion:0,turnCue:0,stabilizationCue:0,spatialOrientation:0,fallRiskCue:0});
export class CatVestibularSystem{
  constructor({smoothing=.4,tiltThreshold=.55,angularThreshold=.65}={}){
    this.smoothing=clamp(smoothing,0,1);
    this.tiltThreshold=clamp(tiltThreshold,0,1);
    this.angularThreshold=clamp(angularThreshold,0,1);
    this.state=empty();
  }
  update(sample={},dt=1/60){
    const s=sample&&typeof sample==="object"?sample:{};
    const pitch=clamp(s.pitch??s.headPitch),roll=clamp(s.roll??s.headRoll),yaw=clamp(s.yaw??s.headYaw);
    const ax=clamp(s.angularVelocityX??s.angularX),ay=clamp(s.angularVelocityY??s.angularY),az=clamp(s.angularVelocityZ??s.angularZ);
    const lx=clamp(s.linearAccelerationX??s.accelerationX),ly=clamp(s.linearAccelerationY??s.accelerationY),lz=clamp(s.linearAccelerationZ??s.accelerationZ);
    const confidence=clamp(s.confidence??1,0,1);
    const angularMotion=Math.min(1,(Math.abs(ax)+Math.abs(ay)+Math.abs(az))/3);
    const linearMotion=Math.min(1,(Math.abs(lx)+Math.abs(ly)+Math.abs(lz))/3);
    const tilt=Math.max(Math.abs(pitch),Math.abs(roll));
    const turnCue=Math.min(1,Math.abs(ay)+Math.abs(yaw)*.35);
    const stabilizationCue=Math.min(1,Math.max(0,(tilt-this.tiltThreshold)/(1-this.tiltThreshold||1))*.55+Math.max(0,(angularMotion-this.angularThreshold)/(1-this.angularThreshold||1))*.45);
    const raw={
      orientationConfidence:confidence,
      headPitch:Math.abs(pitch),headRoll:Math.abs(roll),headYaw:Math.abs(yaw),
      angularMotion,linearMotion,turnCue,
      stabilizationCue,
      spatialOrientation:confidence*(1-Math.min(1,tilt*.65+angularMotion*.35)),
      fallRiskCue:confidence*Math.min(1,Math.max(0,(tilt-.35)/.65)*.65+Math.max(0,(angularMotion-.45)/.55)*.35)
    };
    for(const key of Object.keys(raw))this.state[key]=smooth(this.state[key]??0,raw[key],this.smoothing);
    return this.snapshot();
  }
  snapshot(){return Object.freeze({...this.state});}
  reset(){this.state=empty();return this.snapshot();}
}
