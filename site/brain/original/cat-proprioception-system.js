// DIGI-CAT proprioception prototype.
// Consumes structured pose metadata supplied by an external rig/physics adapter.
// It does not capture transforms or model biological muscle spindles.
const clamp=(value,min=-1,max=1)=>{
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):0;
};
const smooth=(previous,next,alpha)=>previous+(next-previous)*alpha;
const ALLOWED_JOINTS=new Set([
  "head","neck","spine","tail",
  "front_left_shoulder","front_right_shoulder","front_left_elbow","front_right_elbow",
  "front_left_paw","front_right_paw","hind_left_hip","hind_right_hip",
  "hind_left_knee","hind_right_knee","hind_left_paw","hind_right_paw"
]);
const emptyState=()=>({
  jointCount:0,poseConfidence:0,bodyAwareness:0,headOrientation:0,
  spineFlexion:0,forelimbPose:0,hindlimbPose:0,tailPose:0,
  movementSense:0,limbSymmetry:0,poseNovelty:0
});
export class CatProprioceptionSystem {
  constructor({smoothing=.35,maxJoints=48}={}){
    this.smoothing=clamp(smoothing,0,1);
    this.maxJoints=Math.max(1,Math.min(48,Math.floor(Number(maxJoints)||48)));
    this.state=emptyState();
    this.previousPose=new Map();
  }
  update(input=[],dt=1/60){
    const entries=Array.isArray(input)?input:
      Array.isArray(input?.joints)?input.joints:[];
    const valid=[];
    for(const item of entries.slice(0,this.maxJoints)){
      if(!item||typeof item!=="object"||!ALLOWED_JOINTS.has(item.name))continue;
      const position=clamp(item.position);
      const velocity=clamp(item.velocity);
      const confidence=clamp(item.confidence??1,0,1);
      valid.push({name:item.name,position,velocity,confidence});
    }
    const mean=(items,key)=>{
      if(!items.length)return 0;
      return items.reduce((sum,item)=>sum+Math.abs(item[key]),0)/items.length;
    };
    const group=(names)=>valid.filter(item=>names.includes(item.name));
    const head=group(["head","neck"]);
    const spine=group(["spine"]);
    const fore=group(["front_left_shoulder","front_right_shoulder","front_left_elbow","front_right_elbow","front_left_paw","front_right_paw"]);
    const hind=group(["hind_left_hip","hind_right_hip","hind_left_knee","hind_right_knee","hind_left_paw","hind_right_paw"]);
    const tail=group(["tail"]);
    const paired=(left,right)=>{
      const l=valid.find(item=>item.name===left),r=valid.find(item=>item.name===right);
      return l&&r?1-Math.min(1,Math.abs(l.position-r.position)):0;
    };
    let novelty=0;
    for(const item of valid){
      const old=this.previousPose.get(item.name);
      if(old!==undefined)novelty=Math.max(novelty,Math.abs(item.position-old));
      this.previousPose.set(item.name,item.position);
    }
    const raw={
      jointCount:valid.length,
      poseConfidence:valid.length?valid.reduce((s,x)=>s+x.confidence,0)/valid.length:0,
      bodyAwareness:valid.length?Math.min(1,valid.length/8)*(.55+.45*(valid.reduce((s,x)=>s+x.confidence,0)/valid.length)):0,
      headOrientation:mean(head,"position"),
      spineFlexion:mean(spine,"position"),
      forelimbPose:mean(fore,"position"),
      hindlimbPose:mean(hind,"position"),
      tailPose:mean(tail,"position"),
      movementSense:Math.min(1,mean(valid,"velocity")),
      limbSymmetry:(paired("front_left_paw","front_right_paw")+paired("hind_left_paw","hind_right_paw"))/2,
      poseNovelty:Math.min(1,novelty)
    };
    const alpha=this.smoothing;
    for(const key of Object.keys(raw)){
      if(key==="jointCount")this.state[key]=raw[key];
      else this.state[key]=smooth(this.state[key]??0,raw[key],alpha);
    }
    return this.snapshot();
  }
  snapshot(){return Object.freeze({...this.state});}
  reset(){this.state=emptyState();this.previousPose.clear();return this.snapshot();}
}
