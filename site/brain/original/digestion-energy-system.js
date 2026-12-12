// Abstract nutrition, digestion, and energy-balance cues for DIGI-CAT.
// This is a visual/behavioral simulation proxy, not a physiological model.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};

export class DigestionEnergySystem {
  constructor({digestionRate=0.035,absorptionRate=0.018,energyUseRate=0.0008,hydrationLossRate=0.000025}={}) {
    this.digestionRate=clamp(digestionRate,0,0.2);
    this.absorptionRate=clamp(absorptionRate,0,0.2);
    this.energyUseRate=clamp(energyUseRate,0,0.02);
    this.hydrationLossRate=clamp(hydrationLossRate,0,0.002);
    this.stomachFill=0;
    this.digestionProgress=0;
    this.energyReserve=0.75;
    this.hydration=1;
    this.last={stomachFill:0,digestionProgress:0,energyReserve:0.75,hydration:1,appetite:0.25,absorbedEnergy:0,phase:"fasted"};
  }

  update(input={},dt=0) {
    const t=clamp(dt,0,0.25);
    const food=clamp(input.foodIntake);
    const water=clamp(input.waterIntake);
    const activity=clamp(input.activity);
    const resting=input.resting===true;
    const addedFood=food*t*0.8;
    this.stomachFill=clamp(this.stomachFill+addedFood);
    const digested=Math.min(this.stomachFill,this.digestionRate*t*(0.25+this.stomachFill));
    this.stomachFill=clamp(this.stomachFill-digested);
    this.digestionProgress=clamp(this.digestionProgress+digested*0.7);
    const absorbedEnergy=clamp(digested*this.absorptionRate*30,0,0.02);
    const recovery=resting?0.00012*t:0;
    const energyUse=this.energyUseRate*t*(0.2+activity);
    this.energyReserve=clamp(this.energyReserve+absorbedEnergy+recovery-energyUse);
    this.hydration=clamp(this.hydration-this.hydrationLossRate*t*(0.5+activity)+water*t*0.04);
    const appetite=clamp((1-this.stomachFill)*0.55+(1-this.energyReserve)*0.45);
    const phase=this.stomachFill>0.02?(this.stomachFill>0.65?"full":"digesting"):"fasted";
    this.last={stomachFill:this.stomachFill,digestionProgress:this.digestionProgress,energyReserve:this.energyReserve,hydration:this.hydration,appetite,absorbedEnergy,phase};
    return this.snapshot();
  }

  snapshot() { return Object.freeze({...this.last}); }

  reset() {
    this.stomachFill=0;
    this.digestionProgress=0;
    this.energyReserve=0.75;
    this.hydration=1;
    this.last={stomachFill:0,digestionProgress:0,energyReserve:0.75,hydration:1,appetite:0.25,absorbedEnergy:0,phase:"fasted"};
    return this.snapshot();
  }
}
