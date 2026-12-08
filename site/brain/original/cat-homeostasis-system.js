// Internal balance and hormone-like control signals; all are abstract computational proxies.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));
export class CatHomeostasisSystem{
 constructor(){this.state={hydration:1,energyReserve:1,bodyTemperature:0.5,circadian:0,cortisolLike:0,melatoninLike:0,adrenalineLike:0,orexinLike:.5};this.clock=0;}
 update(input={},dt=0){const t=clamp(dt,0,.25);this.clock=(this.clock+t)%86400;const thirst=clamp(input.thirst),fatigue=clamp(input.fatigue),stress=clamp(input.stress),fear=clamp(input.fear),activity=clamp(input.activity),resting=input.resting===true;
 const hydration=clamp(this.state.hydration-t*(.00004+activity*.00004)+ (input.drinking? t*.035:0));const energyReserve=clamp(this.state.energyReserve+t*(resting ? .00012 : (-.00008-activity*.00012))+(input.eating?t*.08:0));
 const dayPhase=(this.clock%86400)/86400;const circadian=.5+.5*Math.sin((dayPhase-.25)*Math.PI*2);
 this.state.hydration=hydration;this.state.energyReserve=energyReserve;this.state.circadian=circadian;
 this.state.cortisolLike=smooth(this.state.cortisolLike,clamp(stress*.7+fear*.5),t*1.8);
 this.state.adrenalineLike=smooth(this.state.adrenalineLike,clamp(fear*.8+activity*.25),t*3);
 this.state.melatoninLike=smooth(this.state.melatoninLike,clamp((1-circadian)*.65+fatigue*.35),t*.7);
 this.state.orexinLike=smooth(this.state.orexinLike,clamp((1-fatigue)*.55+thirst*.25+(.5-circadian)*.2),t*1.1);
 this.state.bodyTemperature=smooth(this.state.bodyTemperature,clamp(.5+activity*.025),t*.3);
 return this.snapshot();}
 snapshot(){return {...this.state};}
}
