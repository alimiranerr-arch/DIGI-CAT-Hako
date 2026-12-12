// Abstract muscle-fiber recruitment, fatigue and recovery cues.
// Educational simulation only: not feline muscle physiology or force measurement.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):min;
const smooth=(a,b,dt,rate=2)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatMuscleFiberSystem{
  constructor(initial={}){this.state={slowFiberRecruitment:.05,fastFiberRecruitment:0,activationLoad:0,fatigue:0,recovery:0,availableCapacity:1,coordination:.5,...initial};for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);}
  update(input={},dt=1/60){
    const activation=input.muscleIntent||{};const vals=Object.values(activation).filter(v=>Number.isFinite(Number(v))).map(v=>clamp(v));
    const mean=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:clamp(input.activation??0);
    const activity=clamp(input.activity??0),urgency=clamp(input.urgency??0),energy=clamp(input.energyReserve??.5);
    const rest=clamp(input.rest??0),perfusion=clamp(input.perfusion??.5),coordination=clamp(input.coordination??.5);
    const load=clamp(mean*.55+activity*.35+urgency*.1),slow=clamp(load*.72+activity*.18+(1-energy)*.1);
    const fast=clamp(Math.max(0,load-.35)*1.45+urgency*.2);
    const fatigueTarget=clamp(load*(.48+fast*.32)+(1-perfusion)*.12+(1-energy)*.08);
    const recoveryTarget=clamp(rest*.48+perfusion*.22+energy*.2+(1-activity)*.1),d=clamp(dt,0,.1);
    this.state.slowFiberRecruitment=smooth(this.state.slowFiberRecruitment,slow,d,3);
    this.state.fastFiberRecruitment=smooth(this.state.fastFiberRecruitment,fast,d,3);
    this.state.activationLoad=smooth(this.state.activationLoad,load,d,3);
    this.state.fatigue=smooth(this.state.fatigue,clamp(fatigueTarget*(1-recoveryTarget*.72)),d,1.25);
    this.state.recovery=smooth(this.state.recovery,recoveryTarget,d,1.5);
    this.state.availableCapacity=smooth(this.state.availableCapacity,clamp(1-this.state.fatigue*.82),d,1.5);
    this.state.coordination=smooth(this.state.coordination,clamp(coordination*(1-this.state.fatigue*.25)),d,2);
    return this.snapshot();
  }
  snapshot(){return Object.freeze({...this.state});}
  reset(){this.state={slowFiberRecruitment:.05,fastFiberRecruitment:0,activationLoad:0,fatigue:0,recovery:0,availableCapacity:1,coordination:.5};return this.snapshot();}
}
