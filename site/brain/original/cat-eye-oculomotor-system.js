const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
/** Normalized eye/gaze cues for an external renderer; not anatomical measurements. */
export class CatEyeOculomotorSystem{
 constructor({blinkInterval=3.8,blinkDuration=.16,smoothing=.28}={}){this.blinkInterval=clamp(blinkInterval,1,12);this.blinkDuration=clamp(blinkDuration,.06,.5);this.smoothing=clamp(smoothing,.01,1);this.reset();}
 update(input={},dt=1/60){
  const d=clamp(finite(dt,1/60),0,.25),light=clamp(input.ambientLight??.5),arousal=clamp(input.arousal??.25);
  const x=clamp(input.attentionX??0,-1,1),y=clamp(input.attentionY??0,-1,1),confidence=clamp(input.fixationConfidence??input.visionConfidence??.5);
  this.blinkRemaining=Math.max(0,this.blinkRemaining-d);this.blinkCountdown-=d;
  if(input.blink===true||(this.blinkCountdown<=0&&this.blinkRemaining<=0)){this.blinkRemaining=Math.max(0,this.blinkDuration-d);this.blinkCountdown=this.blinkInterval;}
  const progress=this.blinkRemaining>0?1-this.blinkRemaining/this.blinkDuration:1;
  const blinkClosure=this.blinkRemaining>0?Math.sin(Math.PI*clamp(progress)):0;
  const k=this.smoothing,target=clamp(.82-light*.58+arousal*.22,.12,1);
  this.state.pupilDilation+=(target-this.state.pupilDilation)*k;
  this.state.gazeX+=(x-this.state.gazeX)*k;this.state.gazeY+=(y-this.state.gazeY)*k;
  const saccadeMagnitude=clamp(Math.hypot(this.state.gazeX-this.previousGazeX,this.state.gazeY-this.previousGazeY)/.35);
  this.previousGazeX=this.state.gazeX;this.previousGazeY=this.state.gazeY;
  const squintCue=clamp(arousal*.12+(1-confidence)*.08);
  return this.snapshot({blinkClosure,eyelidOpenness:clamp(1-blinkClosure-squintCue),saccadeMagnitude,fixationConfidence:confidence,leftRightCoordination:1,squintCue});
 }
 snapshot(extra={}){return Object.freeze({pupilDilation:this.state.pupilDilation,gazeDirectionX:this.state.gazeX,gazeDirectionY:this.state.gazeY,blinkClosure:0,eyelidOpenness:1,saccadeMagnitude:0,fixationConfidence:0,leftRightCoordination:1,squintCue:0,...extra});}
 reset(){this.state={pupilDilation:.5,gazeX:0,gazeY:0};this.previousGazeX=0;this.previousGazeY=0;this.blinkCountdown=this.blinkInterval;this.blinkRemaining=0;return this.snapshot();}
}