// DIGI-CAT olfactory perception adapter.
// Consumes abstract odor-feature metadata from an external sensor/model; it does not identify real chemicals.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const TYPES=new Set(["food","cat_scent","human_scent","plant","outdoor","cleaning_product","smoke_like","unknown"]);

export class CatOlfactoryPerceptionSystem {
  constructor(){
    this.state={samples:[],sampleCount:0,olfactoryActivity:0,dominantType:"unknown",confidence:0,intensity:0,novelty:0,foodCue:0,socialScentCue:0,environmentCue:0,avoidanceCue:0,sourceDirectionX:0};
  }

  update(samples=[],dt=0){
    const delta=clamp(dt,0,.1);
    const list=Array.isArray(samples)?samples.slice(0,24):[];
    const normalized=list.map((sample,index)=>({
      id:String(sample?.id??index).slice(0,64),
      type:TYPES.has(sample?.type)?sample.type:"unknown",
      confidence:clamp(sample?.confidence),
      intensity:clamp(sample?.intensity),
      distance:clamp(sample?.distance,0,1),
      directionX:clamp(sample?.directionX,-1,1),
      novelty:clamp(sample?.novelty)
    })).filter(sample=>sample.confidence>0);
    const ranked=[...normalized].sort((a,b)=>(b.confidence*b.intensity*(1-b.distance))-(a.confidence*a.intensity*(1-a.distance)));
    const focus=ranked[0]||null;
    const maxCue=type=>normalized.reduce((max,item)=>item.type===type?Math.max(max,item.confidence*item.intensity):max,0);
    const foodCue=maxCue("food");
    const socialScentCue=Math.max(maxCue("cat_scent"),maxCue("human_scent"));
    const environmentCue=Math.max(maxCue("plant"),maxCue("outdoor"));
    const avoidanceCue=Math.max(maxCue("smoke_like"),maxCue("cleaning_product"));
    const activity=clamp(normalized.reduce((sum,item)=>sum+item.confidence*item.intensity,0)/3);
    const novelty=clamp(normalized.reduce((sum,item)=>sum+item.confidence*item.novelty,0)/3);
    const blend=1-Math.exp(-delta*8);
    const smooth=(key,value)=>clamp(this.state[key]+(value-this.state[key])*blend);
    this.state={
      samples:normalized,
      sampleCount:normalized.length,
      olfactoryActivity:smooth("olfactoryActivity",activity),
      dominantType:focus?.type||"unknown",
      confidence:focus?.confidence||0,
      intensity:focus?.intensity||0,
      novelty:smooth("novelty",novelty),
      foodCue:smooth("foodCue",foodCue),
      socialScentCue:smooth("socialScentCue",socialScentCue),
      environmentCue:smooth("environmentCue",environmentCue),
      avoidanceCue:smooth("avoidanceCue",avoidanceCue),
      sourceDirectionX:focus?.directionX??0
    };
    return this.snapshot();
  }

  snapshot(){
    return Object.freeze({...this.state,samples:Object.freeze(this.state.samples.map(sample=>Object.freeze({...sample})))});
  }

  reset(){
    this.state={samples:[],sampleCount:0,olfactoryActivity:0,dominantType:"unknown",confidence:0,intensity:0,novelty:0,foodCue:0,socialScentCue:0,environmentCue:0,avoidanceCue:0,sourceDirectionX:0};
    return this.snapshot();
  }
}
