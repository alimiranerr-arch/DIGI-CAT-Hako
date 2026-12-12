// DIGI-CAT somatosensory adapter.
// Consumes structured contact/receptor metadata; it does not simulate biological nerve fibers.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const SITES=new Set(["paw_front_left","paw_front_right","paw_hind_left","paw_hind_right","nose","cheek","whisker_left","whisker_right","back","belly","tail","unknown"]);
const TYPES=new Set(["pressure","light_touch","vibration","texture","slip","whisker_deflection","temperature","unknown"]);

export class CatSomatosensorySystem {
  constructor(){
    this.state={contacts:[],contactCount:0,touchActivity:0,pressure:0,lightTouch:0,vibration:0,textureCue:0,slipCue:0,whiskerActivity:0,temperatureCue:0,contactConfidence:0,dominantSite:"unknown",leftRightBias:0,protectiveAttention:0};
  }

  update(contacts=[],dt=0){
    const delta=clamp(dt,0,.1);
    const list=Array.isArray(contacts)?contacts.slice(0,32):[];
    const normalized=list.map((contact,index)=>({
      id:String(contact?.id??index).slice(0,64),
      site:SITES.has(contact?.site)?contact.site:"unknown",
      type:TYPES.has(contact?.type)?contact.type:"unknown",
      intensity:clamp(contact?.intensity),
      confidence:clamp(contact?.confidence),
      temperature:clamp(contact?.temperature,-1,1),
      directionX:clamp(contact?.directionX,-1,1),
      duration:clamp(contact?.duration)
    })).filter(contact=>contact.confidence>0);
    const weight=item=>item.intensity*item.confidence;
    const cue=type=>normalized.reduce((max,item)=>item.type===type?Math.max(max,weight(item)):max,0);
    const whiskers=normalized.filter(item=>item.type==="whisker_deflection"||item.site.startsWith("whisker_"));
    const pressure=cue("pressure"),lightTouch=cue("light_touch"),vibration=cue("vibration");
    const textureCue=cue("texture"),slipCue=cue("slip");
    const whiskerActivity=whiskers.reduce((max,item)=>Math.max(max,weight(item)),0);
    const temperatureCue=normalized.reduce((max,item)=>item.type==="temperature"?Math.max(max,Math.abs(item.temperature)*item.confidence):max,0);
    const total=normalized.reduce((sum,item)=>sum+weight(item),0);
    const activity=clamp(total/4);
    const focus=[...normalized].sort((a,b)=>weight(b)-weight(a))[0]||null;
    const left=whiskers.filter(item=>item.site==="whisker_left").reduce((sum,item)=>sum+weight(item),0);
    const right=whiskers.filter(item=>item.site==="whisker_right").reduce((sum,item)=>sum+weight(item),0);
    const bias=clamp((right-left+1)/2);
    const protective=clamp(Math.max(slipCue,pressure*.75,temperatureCue*.8));
    const blend=1-Math.exp(-delta*12);
    const smooth=(key,value)=>clamp(this.state[key]+(value-this.state[key])*blend);
    this.state={
      contacts:normalized,contactCount:normalized.length,
      touchActivity:smooth("touchActivity",activity),
      pressure:smooth("pressure",pressure),
      lightTouch:smooth("lightTouch",lightTouch),
      vibration:smooth("vibration",vibration),
      textureCue:smooth("textureCue",textureCue),
      slipCue:smooth("slipCue",slipCue),
      whiskerActivity:smooth("whiskerActivity",whiskerActivity),
      temperatureCue:smooth("temperatureCue",temperatureCue),
      contactConfidence:focus?.confidence||0,
      dominantSite:focus?.site||"unknown",
      leftRightBias:smooth("leftRightBias",whiskers.length?bias:.5)*2-1,
      protectiveAttention:smooth("protectiveAttention",protective)
    };
    return this.snapshot();
  }

  snapshot(){
    return Object.freeze({...this.state,contacts:Object.freeze(this.state.contacts.map(item=>Object.freeze({...item})))});
  }

  reset(){
    this.state={contacts:[],contactCount:0,touchActivity:0,pressure:0,lightTouch:0,vibration:0,textureCue:0,slipCue:0,whiskerActivity:0,temperatureCue:0,contactConfidence:0,dominantSite:"unknown",leftRightBias:0,protectiveAttention:0};
    return this.snapshot();
  }
}
