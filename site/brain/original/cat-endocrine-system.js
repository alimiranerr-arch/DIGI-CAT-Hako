// Abstract endocrine signaling cues for the DIGI-CAT educational simulation.
// Hormone-inspired normalized signals only; no hormone concentrations or physiology are modeled.
const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const smooth=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*clamp(dt,0,.1)));

export class CatEndocrineSystem {
  constructor({responseRate=1.8}={}) {
    this.responseRate=clamp(responseRate,.1,8);
    this.state={stressSignal:.1,sleepSignal:.2,energySignal:.5,appetiteSignal:.4,metabolicSignal:.5,hydrationSignal:.5,circadianSignal:.5};
  }
  update(input={},dt=0) {
    const delta=clamp(dt,0,.1), stress=clamp(input.stress), fear=clamp(input.fear);
    const sleepPressure=clamp(input.sleepPressure), sleepQuality=clamp(input.sleepQuality??.5);
    const energy=clamp(input.energyReserve??.65), appetite=clamp(input.appetite??.5);
    const hydration=clamp(input.hydration??.75), activity=clamp(input.activity);
    const dayPhase=clamp(input.dayPhase??.5), feeding=clamp(input.feeding??0);
    const targets={
      stressSignal:clamp(stress*.65+fear*.35),
      sleepSignal:clamp(sleepPressure*.7+(1-sleepQuality)*.3),
      energySignal:clamp(energy*.7+feeding*.3),
      appetiteSignal:clamp(appetite*.65+(1-energy)*.25+(1-hydration)*.1),
      metabolicSignal:clamp(.35+activity*.35+energy*.2+hydration*.1),
      hydrationSignal:hydration,
      circadianSignal:clamp(.5+Math.cos(dayPhase*Math.PI*2)*.5)
    };
    for(const key of Object.keys(targets)) this.state[key]=smooth(this.state[key],targets[key],this.responseRate,delta);
    return this.snapshot();
  }
  reset(){this.state={stressSignal:.1,sleepSignal:.2,energySignal:.5,appetiteSignal:.4,metabolicSignal:.5,hydrationSignal:.5,circadianSignal:.5};return this.snapshot();}
  snapshot(){return Object.freeze({...this.state});}
}
