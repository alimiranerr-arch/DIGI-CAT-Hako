// Abstract cardiovascular flow cues for the DIGI-CAT educational simulation.
// Normalized behavioral/visual signals only; not physiology or clinical values.
const clamp=(v,min=0,max=1)=>{
  const n=Number(v);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));
const TAU=Math.PI*2;

export class CirculationSystem {
  constructor({restingRate=0.32,responseRate=4,flowCapacity=1}={}) {
    this.restingRate=clamp(restingRate,0.05,1);
    this.responseRate=clamp(responseRate,0,20);
    this.flowCapacity=clamp(flowCapacity,0.1,1);
    this.phase=0;
    this.state={
      pulseRate:this.restingRate, pulsePhase:0, beat:false,
      pumpStrength:0.5, flow:0.5, vascularResistance:0.5,
      oxygenDelivery:0.5, perfusion:0.5, activityDemand:0,
      rhythm:"steady"
    };
  }

  update(input={},dt=0) {
    const t=clamp(dt,0,0.05);
    const activity=clamp(input.activity);
    const arousal=clamp(input.arousal);
    const stress=clamp(input.stress);
    const respiratoryCue=clamp(input.respiratoryCue??0.5);
    const energy=clamp(input.energyReserve??0.75);
    const hydration=clamp(input.hydration??1);
    const stability=clamp(input.stability??1);

    const demand=clamp(activity*.58+arousal*.2+stress*.22);
    const targetRate=clamp(this.restingRate+demand*.48,0.05,1);
    const rate=smooth(this.state.pulseRate,targetRate,this.responseRate*t);
    const previousPhase=this.phase;
    this.phase=(this.phase+rate*t*TAU)%TAU;
    const beat=this.phase<previousPhase;

    const pumpTarget=clamp(.42+demand*.42+stability*.08);
    const pumpStrength=smooth(this.state.pumpStrength,pumpTarget,this.responseRate*t);
    const resistance=clamp(.34+(1-hydration)*.28+stress*.16+(1-stability)*.12,.1,.95);
    const flow=clamp(pumpStrength*this.flowCapacity*(1-resistance*.42));
    const oxygenDelivery=clamp(flow*(.55+respiratoryCue*.45)*(.65+energy*.35));
    const perfusion=clamp(flow*(.7+hydration*.3)*(1-(1-stability)*.25));

    this.state={
      pulseRate:rate,
      pulsePhase:this.phase/TAU,
      beat,
      pumpStrength,
      flow,
      vascularResistance:resistance,
      oxygenDelivery,
      perfusion,
      activityDemand:demand,
      rhythm:"steady"
    };
    return this.snapshot();
  }

  reset() {
    this.phase=0;
    this.state={pulseRate:this.restingRate,pulsePhase:0,beat:false,pumpStrength:.5,flow:.5,vascularResistance:.5,oxygenDelivery:.5,perfusion:.5,activityDemand:0,rhythm:"steady"};
    return this.snapshot();
  }

  snapshot() { return Object.freeze({...this.state}); }
}
