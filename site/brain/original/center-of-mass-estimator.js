// Weighted center-of-mass proxy from caller-supplied normalized body segment positions.
// Segment masses are configurable weights, not measured feline tissue masses.
// Coordinates must be normalized to [-1, 1] in the model's chosen body axes.
const clamp=(value,min=-1,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};

export class CenterOfMassEstimator {
  constructor({segmentWeights={torso:0.55,head:0.12,frontLeft:0.08,frontRight:0.08,hindLeft:0.08,hindRight:0.08,tail:0.01}}={}) {
    this.segmentWeights={...segmentWeights};
    this.reset();
  }

  update(segments={}) {
    let totalWeight=0, weightedX=0, weightedZ=0, count=0;
    for(const [name,position] of Object.entries(segments||{})) {
      const weight=Number(this.segmentWeights[name]);
      if(!position || !Number.isFinite(weight) || weight<=0) continue;
      const x=Number(position.x), z=Number(position.z);
      if(!Number.isFinite(x)||!Number.isFinite(z)) continue;
      const confidence=Number.isFinite(Number(position.confidence))
        ? Math.max(0,Math.min(1,Number(position.confidence))) : 1;
      const effectiveWeight=weight*confidence;
      if(effectiveWeight<=0) continue;
      totalWeight+=effectiveWeight;
      weightedX+=clamp(x)*effectiveWeight;
      weightedZ+=clamp(z)*effectiveWeight;
      count++;
    }
    const available=totalWeight>0;
    this.state=Object.freeze({
      available,
      x:available?clamp(weightedX/totalWeight):0,
      z:available?clamp(weightedZ/totalWeight):0,
      confidence:available?Math.min(1,totalWeight/Math.max(0.000001,Object.values(this.segmentWeights).reduce((s,v)=>s+(Number.isFinite(Number(v))&&Number(v)>0?Number(v):0),0))):0,
      segmentCount:count
    });
    return this.state;
  }

  reset() {
    this.state=Object.freeze({available:false,x:0,z:0,confidence:0,segmentCount:0});
    return this.state;
  }

  snapshot() { return this.state; }
}
