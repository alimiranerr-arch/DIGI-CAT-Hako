// Bounded affect and need-state model. Values are computational proxies, not subjective feelings.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const approach=(current,target,rate,dt)=>current+(target-current)*(1-Math.exp(-rate*dt));
export class CatEmotionNeedsSystem{
  constructor(){this.state={fear:0,stress:0,curiosity:.25,safety:.65,comfort:.6,frustration:0,hunger:0,thirst:0,energy:1,playNeed:.25,socialNeed:.2};}
  update(input={},dt=0){
    const t=clamp(dt,0,.25);
    const hunger=clamp(input.hunger),energy=clamp(input.energy,0,1),novelty=clamp(input.novelty),threat=clamp(input.threat),safe=clamp(input.safe,.0,1);
    const thirst=clamp(input.thirst),playNeed=clamp(input.playNeed),socialNeed=clamp(input.socialNeed);
    const fearTarget=clamp(threat*(1-safe*.75));
    const stressTarget=clamp(fearTarget*.58+hunger*.16+(1-energy)*.12+thirst*.12+clamp(input.externalStress)*.35);
    const curiosityTarget=clamp(novelty*(1-fearTarget*.8)*(1-stressTarget*.55));
    const comfortTarget=clamp(safe*.55+energy*.2+(1-hunger)*.12+(1-thirst)*.13-fearTarget*.45);
    const frustrationTarget=clamp(Math.max(0,clamp(input.blockedGoal)-.15)*.75+Math.max(0,hunger-.8)*.15);
    this.state.fear=approach(this.state.fear,fearTarget,threat>.1?3.8:1.15,t);
    this.state.stress=approach(this.state.stress,stressTarget,2.0,t);
    this.state.curiosity=approach(this.state.curiosity,curiosityTarget,1.4,t);
    this.state.safety=approach(this.state.safety,safe,1.8,t);
    this.state.comfort=approach(this.state.comfort,comfortTarget,1.25,t);
    this.state.frustration=approach(this.state.frustration,frustrationTarget,1.6,t);
    Object.assign(this.state,{hunger,thirst,energy,playNeed,socialNeed});
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
}
