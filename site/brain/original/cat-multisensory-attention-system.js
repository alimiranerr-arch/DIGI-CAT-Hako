// DIGI-CAT multisensory attention fusion.
// Combines normalized metadata from independent perception adapters; not a biological thalamus model.
const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const CHANNELS=Object.freeze(["visual","auditory","olfactory","touch","balance"]);
const WEIGHTS=Object.freeze({visual:.27,auditory:.23,olfactory:.2,touch:.16,balance:.14});
export class CatMultisensoryAttentionSystem{
 constructor(){this.state={channels:Object.fromEntries(CHANNELS.map(k=>[k,0])),salience:0,confidence:0,dominant:"none",attentionX:.5,attentionY:.5,spatialConfidence:0,novelty:0,urgency:0,agreement:0,activeChannels:0};}
 update(input={},dt=.016){
  const raw={visual:clamp(input.visual?.visualActivity??input.visual?.activity??input.visual),auditory:clamp(input.auditory?.orientingCue??input.auditory?.auditoryActivity??input.auditory),olfactory:clamp(input.olfactory?.olfactoryActivity??input.olfactory?.foodCue??input.olfactory),touch:clamp(input.touch?.protectiveAttention??input.touch?.touchActivity??input.touch),balance:clamp(input.balance?.stabilizationCue??input.balance?.spatialOrientation??input.balance)};
  const confidence={visual:clamp(input.visual?.nearestConfidence??input.visual?.confidence??(raw.visual>0?1:0)),auditory:clamp(input.auditory?.confidence??(raw.auditory>0?1:0)),olfactory:clamp(input.olfactory?.confidence??(raw.olfactory>0?1:0)),touch:clamp(input.touch?.contactConfidence??(raw.touch>0?1:0)),balance:clamp(input.balance?.orientationConfidence??(raw.balance>0?1:0))};
  const salience={};for(const k of CHANNELS)salience[k]=clamp(raw[k]*confidence[k]*WEIGHTS[k]);
  const ranked=[...CHANNELS].sort((a,b)=>salience[b]-salience[a]);
  const dominant=salience[ranked[0]]>0?ranked[0]:"none";
  const total=CHANNELS.reduce((s,k)=>s+salience[k],0);
  const active=CHANNELS.filter(k=>raw[k]>.05);
  const agreement=active.length<2?0:clamp(active.reduce((s,k)=>s+confidence[k],0)/active.length*(1-(Math.max(...active.map(k=>raw[k]))-Math.min(...active.map(k=>raw[k])))));
  const visual=input.visual||{},auditory=input.auditory||{},olfactory=input.olfactory||{};
  const positions=[{x:clamp(visual.attentionX??.5),y:clamp(visual.attentionY??.5),w:salience.visual},
   {x:clamp((auditory.directionX+1)/2),y:clamp((auditory.directionY+1)/2),w:salience.auditory},
   {x:clamp((olfactory.sourceDirectionX+1)/2),y:.5,w:salience.olfactory}].filter(p=>p.w>0);
  const positionWeight=positions.reduce((s,p)=>s+p.w,0);
  const targetX=positionWeight?positions.reduce((s,p)=>s+p.x*p.w,0)/positionWeight:.5;
  const targetY=positionWeight?positions.reduce((s,p)=>s+p.y*p.w,0)/positionWeight:.5;
  const delta=clamp(dt,0,.1),blend=1-Math.exp(-delta*10);
  const smooth=(old,next)=>clamp(old+(next-old)*blend);
  const novelty=clamp(input.visual?.sceneNovelty??0)*.45+clamp(input.auditory?.novelty??0)*.3+clamp(input.olfactory?.novelty??0)*.25;
  const urgency=Math.max(clamp(input.visual?.obstacleCue??0),clamp(input.touch?.protectiveAttention??0),clamp(input.balance?.fallRiskCue??0));
  this.state={channels:Object.fromEntries(CHANNELS.map(k=>[k,smooth(this.state.channels[k],raw[k])])),salience:smooth(this.state.salience,clamp(total)),confidence:smooth(this.state.confidence,dominant==="none"?0:confidence[dominant]),dominant,attentionX:smooth(this.state.attentionX,targetX),attentionY:smooth(this.state.attentionY,targetY),spatialConfidence:smooth(this.state.spatialConfidence,clamp(positionWeight)),novelty:smooth(this.state.novelty,novelty),urgency:smooth(this.state.urgency,urgency),agreement:smooth(this.state.agreement,agreement),activeChannels:active.length};
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state,channels:Object.freeze({...this.state.channels})});}
 reset(){this.state={channels:Object.fromEntries(CHANNELS.map(k=>[k,0])),salience:0,confidence:0,dominant:"none",attentionX:.5,attentionY:.5,spatialConfidence:0,novelty:0,urgency:0,agreement:0,activeChannels:0};return this.snapshot();}
}
