// DIGI-CAT auditory perception adapter.
// Consumes structured audio-event metadata from an external audio model; it does not decode waveforms.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const TYPES=new Set(["cat_vocalization","human_voice","footsteps","door_sound","toy_sound","food_container","music","traffic","impact","ambient","unknown"]);

export class CatAuditoryPerceptionSystem {
  constructor(){
    this.state={events:[],eventCount:0,auditoryActivity:0,nearestType:"unknown",confidence:0,intensity:0,distance:1,directionX:0,orientingCue:0,vocalCue:0,humanVoiceCue:0,environmentalNoise:0,novelty:0};
  }

  update(events=[],dt=0){
    const delta=clamp(dt,0,0.1);
    const list=Array.isArray(events)?events.slice(0,24):[];
    const normalized=list.map((event,index)=>({
      id:String(event?.id??index).slice(0,64),
      type:TYPES.has(event?.type)?event.type:"unknown",
      confidence:clamp(event?.confidence),
      intensity:clamp(event?.intensity),
      distance:clamp(event?.distance,0,1),
      directionX:clamp(event?.directionX,-1,1),
      directionY:clamp(event?.directionY,-1,1),
      duration:clamp(event?.duration,0,1)
    })).filter(event=>event.confidence>0);
    const ranked=[...normalized].sort((a,b)=>(b.confidence*b.intensity*(1-b.distance))-(a.confidence*a.intensity*(1-a.distance)));
    const focus=ranked[0]||null;
    const vocalCue=normalized.reduce((max,event)=>event.type==="cat_vocalization"?Math.max(max,event.confidence*event.intensity):max,0);
    const humanVoiceCue=normalized.reduce((max,event)=>event.type==="human_voice"?Math.max(max,event.confidence*event.intensity):max,0);
    const environmentalNoise=normalized.reduce((max,event)=>["traffic","impact","ambient"].includes(event.type)?Math.max(max,event.confidence*event.intensity):max,0);
    const novelty=normalized.reduce((sum,event)=>sum+event.confidence*(event.type==="unknown"?.3:.08),0)/3;
    const activity=clamp(normalized.reduce((sum,event)=>sum+event.confidence*event.intensity,0)/3);
    const blend=1-Math.exp(-delta*10);
    const smooth=(key,value)=>clamp(this.state[key]+(value-this.state[key])*blend);
    this.state={
      events:normalized,
      eventCount:normalized.length,
      auditoryActivity:smooth("auditoryActivity",activity),
      nearestType:focus?.type||"unknown",
      confidence:focus?.confidence||0,
      intensity:focus?.intensity||0,
      distance:focus?.distance??1,
      directionX:focus?.directionX??0,
      orientingCue:smooth("orientingCue",focus?focus.confidence*focus.intensity*(1-focus.distance):0),
      vocalCue:smooth("vocalCue",vocalCue),
      humanVoiceCue:smooth("humanVoiceCue",humanVoiceCue),
      environmentalNoise:smooth("environmentalNoise",environmentalNoise),
      novelty:smooth("novelty",clamp(novelty))
    };
    return this.snapshot();
  }

  snapshot(){
    return Object.freeze({...this.state,events:Object.freeze(this.state.events.map(event=>Object.freeze({...event})))});
  }

  reset(){
    this.state={events:[],eventCount:0,auditoryActivity:0,nearestType:"unknown",confidence:0,intensity:0,distance:1,directionX:0,orientingCue:0,vocalCue:0,humanVoiceCue:0,environmentalNoise:0,novelty:0};
    return this.snapshot();
  }
}
