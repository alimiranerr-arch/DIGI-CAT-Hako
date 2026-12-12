// DIGI-CAT object tracking and short-horizon persistence.
// Tracks structured detections supplied by the vision adapter; it does not process camera frames.
const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const MAX_TRACKS=32,MAX_GAP=4;
export class CatObjectTrackingSystem{
 constructor(){this.tracks=new Map();this.state={targetId:"",targetType:"unknown",visible:false,confidence:0,x:.5,y:.5,predictedX:.5,predictedY:.5,velocityX:0,velocityY:0,distance:1,objectPermanence:0,trackCount:0};}
 update(detections=[],dt=1/60){
  const delta=clamp(dt,0,.25),seen=new Set(),list=Array.isArray(detections)?detections.slice(0,MAX_TRACKS):[];
  for(const item of list){
   const id=String(item?.id??"").slice(0,64);if(!id)continue;
   const box=item?.box||item?.bbox||{},x=clamp((box.x??item.x??0)+(box.width??item.width??0)/2),y=clamp((box.y??item.y??0)+(box.height??item.height??0)/2);
   const confidence=clamp(item.confidence),old=this.tracks.get(id);
   const vx=old&&delta>0?clamp((x-old.x)/delta,-2,2):clamp(item.velocityX,-2,2);
   const vy=old&&delta>0?clamp((y-old.y)/delta,-2,2):clamp(item.velocityY,-2,2);
   this.tracks.set(id,{id,type:String(item.type||"unknown").slice(0,24),x,y,vx,vy,distance:clamp(item.distance,0,1),confidence:clamp(old?old.confidence*.35+confidence*.65:confidence),age:(old?.age||0)+delta,missed:0,visible:true});
   seen.add(id);
  }
  for(const [id,t] of this.tracks){
   if(!seen.has(id)){t.visible=false;t.missed+=delta;t.confidence=clamp(t.confidence*Math.exp(-delta*.9));t.x=clamp(t.x+t.vx*delta);t.y=clamp(t.y+t.vy*delta);if(t.missed>MAX_GAP||t.confidence<.025)this.tracks.delete(id);}
  }
  const ranked=[...this.tracks.values()].sort((a,b)=>(b.confidence*(1-b.distance)*(b.visible?1:.72))-(a.confidence*(1-a.distance)*(a.visible?1:.72)));
  const target=ranked[0]||null,permanence=target?clamp(target.confidence*(target.visible?1:.8)):0;
  this.state={targetId:target?.id||"",targetType:target?.type||"unknown",visible:!!target?.visible,confidence:target?.confidence||0,x:target?.x??.5,y:target?.y??.5,predictedX:target?clamp(target.x+target.vx*Math.min(.35,delta*3)):.5,predictedY:target?clamp(target.y+target.vy*Math.min(.35,delta*3)):.5,velocityX:target?.vx||0,velocityY:target?.vy||0,distance:target?.distance??1,objectPermanence:permanence,trackCount:this.tracks.size};
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state,tracks:Object.freeze([...this.tracks.values()].map(t=>Object.freeze({...t}))) });}
 reset(){this.tracks.clear();this.state={targetId:"",targetType:"unknown",visible:false,confidence:0,x:.5,y:.5,predictedX:.5,predictedY:.5,velocityX:0,velocityY:0,distance:1,objectPermanence:0,trackCount:0};return this.snapshot();}
}
