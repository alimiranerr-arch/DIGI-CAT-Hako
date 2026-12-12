const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
/** Behavioral vocalization cues only; this module does not synthesize or play audio. */
export class CatVocalizationSystem{
 constructor({smoothing=.35}={}){this.smoothing=clamp(smoothing,.01,1);this.reset();}
 update(input={},dt=1/60){
  const fear=clamp(input.fear),stress=clamp(input.stress),hunger=clamp(input.hunger),thirst=clamp(input.thirst),curiosity=clamp(input.curiosity),comfort=clamp(input.comfort??.5),play=clamp(input.playNeed),social=clamp(input.socialNeed),energy=clamp(input.energy??.7),arousal=clamp(input.arousal??.2),attention=clamp(input.attention??.3),safe=clamp(input.safe??.7),painCue=clamp(input.discomfortCue),humanNearby=clamp(input.humanNearby),catNearby=clamp(input.catNearby);
  let vocalization="silent",intensity=0,pitch=0,duration=0,urgency=0;
  if(painCue>.78||fear>.88){vocalization="distress-call";intensity=clamp(Math.max(painCue,fear));pitch=.82;duration=.72;urgency=1;}
  else if(fear>.62||stress>.82){vocalization="hiss-growl-cue";intensity=clamp(Math.max(fear,stress)*.85);pitch=.28;duration=.55;urgency=.8;}
  else if(comfort>.72&&energy>.25&&stress<.35){vocalization="purr-cue";intensity=clamp(.25+comfort*.55);pitch=.18;duration=.9;}
  else if(hunger>.72||thirst>.78||social>.82){vocalization="meow";intensity=clamp(Math.max(hunger,thirst,social)*.8);pitch=.65;duration=.42;urgency=clamp(Math.max(hunger,thirst,social)*.7);}
  else if(play>.72&&energy>.35){vocalization="trill-chirp";intensity=clamp(.35+play*.45);pitch=.9;duration=.24;}
  else if(curiosity>.72&&attention>.5){vocalization="chirp";intensity=clamp(curiosity*.55);pitch=.88;duration=.2;}
  else if(humanNearby>.6||catNearby>.6){vocalization="social-trill";intensity=.38;pitch=.72;duration=.3;}
  const target={intensity,pitch,duration,urgency,breathSupport:clamp(intensity*(.35+arousal*.4)),};
  for(const [k,v] of Object.entries(target))this.state[k]+=(v-this.state[k])*this.smoothing;
  this.state.active=vocalization!=="silent";
  this.state.vocalization=vocalization;
  this.state.trigger=vocalization==="silent"?"none":vocalization==="meow"?"need-or-social":vocalization==="purr-cue"?"comfort":vocalization==="hiss-growl-cue"?"defensive-alert":vocalization==="distress-call"?"distress":vocalization.includes("chirp")||vocalization==="social-trill"?"social-or-curiosity":"none";
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state});}
 reset(){this.state={active:false,vocalization:"silent",trigger:"none",intensity:0,pitch:0,duration:0,urgency:0,breathSupport:0};return this.snapshot();}
}