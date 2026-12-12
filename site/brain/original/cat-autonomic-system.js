// Abstract autonomic regulation cues for the DIGI-CAT educational simulation.
// Normalized control signals only; not a biological nerve model or medical reference.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const smooth=(current,target,rate,dt)=>current+(target-current)*(1-Math.exp(-rate*clamp(dt,0,0.1)));

export class CatAutonomicSystem {
  constructor({responseRate=3.2}={}) {
    this.responseRate=clamp(responseRate,0.1,12);
    this.state={
      sympatheticDrive:0.2,parasympatheticDrive:0.65,autonomicBalance:0.5,
      recoveryDrive:0.65,alertness:0.25,stressLoad:0.1,
      heartRateModifier:0.2,breathingModifier:0.2,pupilCue:0.2,
      digestionModifier:0.7,tremorCue:0
    };
  }

  update(input={},dt=0) {
    const delta=clamp(dt,0,0.1);
    const stress=clamp(input.stress);
    const fear=clamp(input.fear);
    const arousal=clamp(input.arousal);
    const activity=clamp(input.activity);
    const energy=clamp(input.energyReserve??0.75);
    const hydration=clamp(input.hydration??1);
    const safety=clamp(input.safety??0.65);
    const recovery=clamp(input.recovery??0);
    const relax=clamp(input.relax??0);
    const threat=clamp(input.threat??Math.max(stress,fear));
    const sympatheticTarget=clamp(stress*.34+fear*.28+arousal*.18+activity*.12+threat*.08);
    const parasympatheticTarget=clamp((1-sympatheticTarget)*.48+safety*.24+recovery*.18+relax*.1);
    const sympatheticDrive=smooth(this.state.sympatheticDrive,sympatheticTarget,this.responseRate,delta);
    const parasympatheticDrive=smooth(this.state.parasympatheticDrive,parasympatheticTarget,this.responseRate,delta);
    const stressLoad=smooth(this.state.stressLoad,clamp(stress*.45+fear*.35+threat*.2),this.responseRate*.65,delta);
    const recoveryDrive=clamp(parasympatheticDrive*(.55+energy*.2+hydration*.1)+(1-sympatheticDrive)*.15);
    const autonomicBalance=clamp((parasympatheticDrive-sympatheticDrive+1)*.5);
    this.state={
      sympatheticDrive,parasympatheticDrive,autonomicBalance,recoveryDrive,stressLoad,
      alertness:clamp(sympatheticDrive*.65+arousal*.2+activity*.15),
      heartRateModifier:clamp(sympatheticDrive*.75+activity*.25),
      breathingModifier:clamp(sympatheticDrive*.65+activity*.2+stressLoad*.15),
      pupilCue:clamp(sympatheticDrive*.8+arousal*.2),
      digestionModifier:clamp(parasympatheticDrive*(1-activity*.25)),
      tremorCue:clamp(Math.max(0,sympatheticDrive-.55)*.7+stressLoad*.2)
    };
    return this.snapshot();
  }

  reset() {
    this.state={sympatheticDrive:0.2,parasympatheticDrive:0.65,autonomicBalance:0.5,recoveryDrive:0.65,alertness:0.25,stressLoad:0.1,heartRateModifier:0.2,breathingModifier:0.2,pupilCue:0.2,digestionModifier:0.7,tremorCue:0};
    return this.snapshot();
  }

  snapshot() { return Object.freeze({...this.state}); }
}
