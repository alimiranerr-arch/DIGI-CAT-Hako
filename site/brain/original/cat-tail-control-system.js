const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
/** Normalized tail posture and counterbalance cues; not anatomical angles or bone transforms. */
export class CatTailControlSystem{
 constructor({smoothing=.3,swayRate=2.4}={}){this.smoothing=clamp(smoothing,.01,1);this.swayRate=clamp(swayRate,.2,8);this.phase=0;this.reset();}
 update(input={},dt=1/60){
  const d=clamp(finite(dt,1/60),0,.25),speed=clamp(input.speed),turn=clamp(input.turn,-1,1),balance=clamp(input.balance??1),recovery=clamp(input.recovery),stress=clamp(input.stress),fear=clamp(input.fear),arousal=clamp(input.arousal??.2),angular=clamp(input.angularMotion);
  this.phase=(this.phase+d*this.swayRate*(.25+speed))%(Math.PI*2);
  const instability=clamp((1-balance)*.65+recovery*.55+angular*.2);
  const targets={tailYaw:clamp(turn*.62,-1,1),tailPitch:clamp(.12+speed*.22+arousal*.12-fear*.42-stress*.16-instability*.18,-1,1),tailSway:clamp(Math.sin(this.phase)*speed*(.18+instability*.22),-1,1),tailCounterbalance:clamp(Math.abs(turn)*.45+instability*.65),tailTension:clamp(stress*.35+fear*.5+instability*.3),tailRelaxation:clamp((1-stress*.55)*(1-fear*.65)*(1-instability*.55)),tailTipMotion:clamp(Math.abs(Math.sin(this.phase*1.7))*speed*.35+arousal*.12)};
  for(const [key,value] of Object.entries(targets))this.state[key]+=(value-this.state[key])*this.smoothing;
  return this.snapshot({balanceCue:balance,recoveryCue:recovery,phase:this.phase,postureState:instability>.62?"stabilizing":fear>.65?"guarded":stress>.65?"tense":speed>.1?"moving":"relaxed"});
 }
 snapshot(extra={}){return Object.freeze({...this.state,balanceCue:1,recoveryCue:0,phase:this.phase,postureState:"relaxed",...extra});}
 reset(){this.phase=0;this.state={tailYaw:0,tailPitch:.12,tailSway:0,tailCounterbalance:0,tailTension:0,tailRelaxation:1,tailTipMotion:0};return this.snapshot();}
}