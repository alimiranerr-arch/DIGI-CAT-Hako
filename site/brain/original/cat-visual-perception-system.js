// DIGI-CAT visual perception adapter.
// Consumes detections from an external vision model; it does not process pixels itself.
const clamp=(value,min=0,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
};
const MAX_OBJECTS=32;
const TYPES=new Set(["food","toy","person","cat","obstacle","door","furniture","unknown"]);

export class CatVisualPerceptionSystem {
  constructor(){
    this.state={objects:[],objectCount:0,visualActivity:0,motionLevel:0,nearestDistance:1,nearestType:"unknown",nearestConfidence:0,attentionX:0.5,attentionY:0.5,obstacleCue:0,targetCue:0,sceneNovelty:0};
  }

  update(detections=[],dt=0){
    const delta=clamp(dt,0,0.1);
    const list=Array.isArray(detections)?detections.slice(0,MAX_OBJECTS):[];
    const objects=list.map((item,index)=>{
      const box=item?.box||item?.bbox||{};
      const type=TYPES.has(item?.type)?item.type:"unknown";
      return {
        id:String(item?.id??index).slice(0,64),
        type,
        confidence:clamp(item?.confidence),
        x:clamp(box.x??item?.x,0,1),
        y:clamp(box.y??item?.y,0,1),
        width:clamp(box.width??item?.width,0,1),
        height:clamp(box.height??item?.height,0,1),
        distance:clamp(item?.distance,0,1),
        velocityX:clamp(item?.velocityX,-1,1),
        velocityY:clamp(item?.velocityY,-1,1)
      };
    }).filter(object=>object.confidence>0);

    const ranked=[...objects].sort((a,b)=>(b.confidence*(1-b.distance))-(a.confidence*(1-a.distance)));
    const focus=ranked[0]||null;
    const motionLevel=objects.reduce((sum,item)=>sum+Math.min(1,Math.hypot(item.velocityX,item.velocityY)),0)/Math.max(1,objects.length);
    const obstacleCue=objects.reduce((max,item)=>item.type==="obstacle"?Math.max(max,item.confidence*(1-item.distance)):max,0);
    const targetCue=objects.reduce((max,item)=>["food","toy","person","cat"].includes(item.type)?Math.max(max,item.confidence*(1-item.distance)):max,0);
    const visualActivity=clamp(objects.reduce((sum,item)=>sum+item.confidence,0)/4+motionLevel*.35);
    const sceneNovelty=clamp(objects.reduce((sum,item)=>sum+item.confidence*(item.type==="unknown"?.25:.1),0)/3);
    const blend=1-Math.exp(-delta*12);
    const previous=this.state;
    const smooth=(key,next)=>clamp(previous[key]+(next-previous[key])*blend,0,1);
    this.state={
      objects,
      objectCount:objects.length,
      visualActivity:smooth("visualActivity",visualActivity),
      motionLevel:smooth("motionLevel",motionLevel),
      nearestDistance:focus?focus.distance:smooth("nearestDistance",1),
      nearestType:focus?.type||"unknown",
      nearestConfidence:focus?.confidence||0,
      attentionX:focus?focus.x+focus.width/2:0.5,
      attentionY:focus?focus.y+focus.height/2:0.5,
      obstacleCue:smooth("obstacleCue",obstacleCue),
      targetCue:smooth("targetCue",targetCue),
      sceneNovelty:smooth("sceneNovelty",sceneNovelty)
    };
    return this.snapshot();
  }

  snapshot(){
    return Object.freeze({...this.state,objects:Object.freeze(this.state.objects.map(item=>Object.freeze({...item})))});
  }

  reset(){
    this.state={objects:[],objectCount:0,visualActivity:0,motionLevel:0,nearestDistance:1,nearestType:"unknown",nearestConfidence:0,attentionX:0.5,attentionY:0.5,obstacleCue:0,targetCue:0,sceneNovelty:0};
    return this.snapshot();
  }
}
