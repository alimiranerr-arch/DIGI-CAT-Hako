const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
/** Bilateral semantic ear-orientation cues; an external rig must animate the ears. */
export class CatEarOculomotorSystem{
 constructor({smoothing=.32,alertThreshold=.42}={}){this.smoothing=clamp(smoothing,.01,1);this.alertThreshold=clamp(alertThreshold);this.reset();}
 update(input={},dt=1/60){
  const d=clamp(finite(dt,1/60),0,.25),events=Array.isArray(input.audioEvents)?input.audioEvents.slice(0,24):[];
  const focus=events.filter(e=>clamp(e?.confidence)>0).sort((a,b)=>(clamp(b.confidence)*clamp(b.intensity)*(1-clamp(b.distance,0,1)))-(clamp(a.confidence)*clamp(a.intensity)*(1-clamp(a.distance,0,1))))[0];
  const direction=clamp(input.directionX??focus?.directionX??0,-1,1),intensity=clamp(input.intensity??focus?.intensity??input.auditoryActivity??0),confidence=clamp(input.confidence??focus?.confidence??input.orientingCue??0);
  const cue=clamp(intensity*confidence*(1-clamp(input.distance??focus?.distance??1,0,1))),alertness=clamp(input.alertness??input.arousal??.2);
  const targets={leftEarYaw:clamp(direction*.72+cue*.12,-1,1),rightEarYaw:clamp(direction*.72-cue*.12,-1,1),earLift:clamp(.25+alertness*.5+cue*.25),earPinningCue:clamp(Math.max(0,alertness-.65)*.65+Math.max(0,intensity-.75)*.25),orientingStrength:cue};
  for(const [key,value] of Object.entries(targets))this.state[key]+=(value-this.state[key])*this.smoothing;
  const movement=Math.hypot(this.state.leftEarYaw-this.previous.leftEarYaw,this.state.rightEarYaw-this.previous.rightEarYaw);
  this.previous={leftEarYaw:this.state.leftEarYaw,rightEarYaw:this.state.rightEarYaw};
  return this.snapshot({soundDirectionX:direction,soundConfidence:confidence,soundIntensity:intensity,earTwitchCue:clamp(movement/Math.max(d,.001)*.04),attentionState:cue>=this.alertThreshold?"orienting":alertness>.7?"alert":"neutral"});
 }
 snapshot(extra={}){return Object.freeze({...this.state,soundDirectionX:0,soundConfidence:0,soundIntensity:0,earTwitchCue:0,attentionState:"neutral",...extra});}
 reset(){this.state={leftEarYaw:0,rightEarYaw:0,earLift:.35,earPinningCue:0,orientingStrength:0};this.previous={leftEarYaw:0,rightEarYaw:0};return this.snapshot();}
}