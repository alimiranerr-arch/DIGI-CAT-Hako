const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
/** Renderer-independent facial expression cues; normalized values, not anatomical measurements. */
export class CatFacialExpressionSystem{
 constructor({smoothing=.35}={}){this.smoothing=clamp(smoothing,.01,1);this.reset();}
 update(input={},dt=1/60){
  const fear=clamp(input.fear),stress=clamp(input.stress),curiosity=clamp(input.curiosity),comfort=clamp(input.comfort??.5),arousal=clamp(input.arousal??.2),playfulness=clamp(input.playfulness??0),attention=clamp(input.attention??.3),blink=clamp(input.blink),pupil=clamp(input.pupilDilation??arousal),earPin=clamp(input.earPin),whisker=clamp(input.whiskerActivity??0);
  const targets={
   eyelidOpenness:clamp(.72+attention*.18+curiosity*.12-fear*.18-stress*.1-blink),
   browTension:clamp(fear*.52+stress*.38+arousal*.1),
   muzzleTension:clamp(fear*.38+stress*.32+playfulness*.12),
   whiskerForward:clamp(curiosity*.58+attention*.25+whisker*.2),
   whiskerBack:clamp(fear*.55+stress*.25+earPin*.2),
   mouthOpenness:clamp(playfulness*.22+arousal*.08),
   pupilDilation:clamp(pupil*.72+fear*.18+attention*.1),
   cheekLift:clamp(comfort*.48+playfulness*.2),
   facialRelaxation:clamp(comfort*(1-stress*.55)*(1-fear*.5))
  };
  for(const [k,v] of Object.entries(targets))this.state[k]+=(v-this.state[k])*this.smoothing;
  const expressionState=fear>.7?"fear-alert":stress>.7?"tense":curiosity>.65?"curious":playfulness>.65?"playful":comfort>.7?"relaxed":"neutral";
  return this.snapshot({expressionState});
 }
 snapshot(extra={}){return Object.freeze({...this.state,expressionState:"neutral",...extra});}
 reset(){this.state={eyelidOpenness:.72,browTension:0,muzzleTension:0,whiskerForward:0,whiskerBack:0,mouthOpenness:0,pupilDilation:.2,cheekLift:.24,facialRelaxation:.5};return this.snapshot();}
}