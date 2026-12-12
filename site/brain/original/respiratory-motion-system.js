// Abstract respiratory motion oscillator for the DIGI-CAT visual simulation.
// It emits normalized chest-motion cues, not measured physiology or clinical values.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};

export class RespiratoryMotionSystem {
  constructor({restRateHz=0.24,activityGainHz=0.42,stressGainHz=0.12}={}) {
    this.restRateHz=clamp(restRateHz,0.05,1.2);
    this.activityGainHz=clamp(activityGainHz,0,1.2);
    this.stressGainHz=clamp(stressGainHz,0,0.6);
    this.phase=0;
    this.last={rateHz:this.restRateHz,phase:0,amplitude:0.35,chestExpansion:0.5,breathing:"inhale"};
  }

  update(input={},dt=0) {
    const delta=clamp(dt,0,0.05);
    const activity=clamp(input.activity,0,1);
    const arousal=clamp(input.arousal,0,1);
    const stress=clamp(input.stress,0,1);
    const rateHz=clamp(this.restRateHz+activity*this.activityGainHz+Math.max(arousal,stress)*this.stressGainHz,0.05,2);
    const amplitude=clamp(0.28+activity*0.22+Math.max(arousal,stress)*0.12,0.12,0.75);
    this.phase=(this.phase+rateHz*delta)%1;
    const wave=(Math.sin(this.phase*Math.PI*2)+1)/2;
    const chestExpansion=clamp(0.5+(wave-0.5)*2*amplitude);
    this.last={
      rateHz,
      phase:this.phase,
      amplitude,
      chestExpansion,
      breathing:this.phase<0.5?"inhale":"exhale"
    };
    return this.snapshot();
  }

  snapshot() {
    return Object.freeze({...this.last});
  }

  reset() {
    this.phase=0;
    this.last={rateHz:this.restRateHz,phase:0,amplitude:0,chestExpansion:0.5,breathing:"inhale"};
    return this.snapshot();
  }
}
