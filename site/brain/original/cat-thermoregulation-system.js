// DIGI-CAT abstract thermoregulation cues. Educational simulation only.
const clamp=(v,min=0,max=1)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):0;
const smooth=(a,b,dt,rate=.7)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));
export class CatThermoregulationSystem{
  constructor(initial={}){
    this.state={thermalComfort:.8,heatLoad:0,coldLoad:0,coolingDrive:0,warmingDrive:0,pantingCue:0,peripheralFlowCue:.5,thermalEnergyCost:0,...initial};
    for(const k of Object.keys(this.state))this.state[k]=clamp(this.state[k]);
  }
  update(input={},dt=1/60){
    const ambient=clamp(input.ambientTemperature??.5);
    const body=clamp(input.bodyTemperature??.5);
    const activity=clamp(input.activity??0);
    const humidity=clamp(input.humidity??.5);
    const hydration=clamp(input.hydration??.5);
    const insulation=clamp(input.coatInsulation??.5);
    const airflow=clamp(input.airflow??.5);
    const metabolicHeat=clamp(input.metabolicHeat??activity*.45);
    const heat=clamp(Math.max(0,ambient-.55)*1.65+Math.max(0,body-.58)*1.8+metabolicHeat*.35+humidity*.08-airflow*.12);
    const cold=clamp(Math.max(0,.45-ambient)*1.65+Math.max(0,.44-body)*1.8+Math.max(0,.5-insulation)*.12);
    const comfort=clamp(1-Math.max(heat,cold)*1.35);
    const cooling=clamp(heat*.62+activity*.12);
    const warming=clamp(cold*.72);
    const panting=clamp(heat*(.45+humidity*.25)+(1-hydration)*.12);
    const flow=clamp(.5+heat*.42-cold*.38);
    const cost=clamp(heat*.28+cold*.3+cooling*.12+warming*.12);
    const d=clamp(dt,0,.1);
    for(const [k,v] of Object.entries({thermalComfort:comfort,heatLoad:heat,coldLoad:cold,coolingDrive:cooling, warmingDrive:warming,pantingCue:panting,peripheralFlowCue:flow,thermalEnergyCost:cost}))this.state[k]=smooth(this.state[k],v,d,k==="thermalComfort"?.55:.8);
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  reset(){this.state={thermalComfort:.8,heatLoad:0,coldLoad:0,coolingDrive:0,warmingDrive:0,pantingCue:0,peripheralFlowCue:.5,thermalEnergyCost:0};return this.snapshot();}
}
