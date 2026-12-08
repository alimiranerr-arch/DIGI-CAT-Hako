// DIGI-CAT world perception and adaptive behavior (Parts 31–40).
// Normalized game cues; not a biological or conscious-cat model.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,r)=>clamp(a+(b-a)*clamp(r));
export class CatWorldLearningSystems{
 constructor(){this.objects={};this.associations={};this.map={x:0,z:0,confidence:0};this.state={objectPermanence:0,causeEffectLearning:0,generalization:0,worldModel:0,motionPrediction:0,socialFeedback:0,multisensoryFusion:0,uncertainty:1,habitStrength:0,personality:{curiosity:.5,courage:.5,playfulness:.5,sociability:.5,caution:.5}};this.lastAction="explore";this.events=[];}
 update(input={},dt=1/60){
  const r=clamp(dt*2.5),s=this.state;
  const id=String(input.objectId||"target");
  const visible=clamp(input.objectVisible),distance=clamp(input.objectDistance??1);
  const old=this.objects[id]||{seen:0,lastDistance:1,confidence:0};
  if(visible>0){old.seen+=dt;old.lastDistance=distance;old.confidence=clamp(old.confidence+r*.18);}
  else old.confidence=clamp(old.confidence-r*.08);
  this.objects[id]=old;
  const objectScore=visible>0?visible:old.confidence*.85;
  s.objectPermanence=clamp(s.objectPermanence+(objectScore-s.objectPermanence)*r);
  const action=String(input.action||"explore"),outcome=String(input.outcome||"none"),pair=action+"->"+outcome;
  if(outcome!=="none"){this.associations[pair]=clamp((this.associations[pair]||0)+r*.12);s.causeEffectLearning=clamp(s.causeEffectLearning+r*.1);}
  s.generalization=clamp(s.generalization+(clamp(input.similarTaskSuccess)-s.generalization)*r*.35);
  const x=Number(input.x)||0,z=Number(input.z)||0;
  this.map.x=this.map.x+(x-this.map.x)*r;this.map.z=this.map.z+(z-this.map.z)*r;
  this.map.confidence=clamp(this.map.confidence+(clamp(input.mapCue)-this.map.confidence)*r);
  s.worldModel=clamp((this.map.confidence+objectScore)/2);
  const velocity=Number(input.targetVelocity)||0;
  s.motionPrediction=clamp(s.motionPrediction+(clamp(Math.abs(velocity)*.25)-s.motionPrediction)*r);
  s.socialFeedback=clamp(s.socialFeedback+(clamp(input.socialResponse)-s.socialFeedback)*r);
  const channels=input.senses||{};
  const vals=["visual","auditory","smell","touch"].map(k=>clamp(channels[k]));
  const active=vals.filter(v=>v>0.05);
  const fused=active.length?clamp(active.reduce((a,b)=>a+b,0)/active.length*Math.min(1,active.length/2)):0;
  s.multisensoryFusion=clamp(s.multisensoryFusion+(fused-s.multisensoryFusion)*r);
  const uncertainty=clamp(input.uncertainty??(1-Math.max(objectScore,this.map.confidence)));
  s.uncertainty=clamp(s.uncertainty+(uncertainty-s.uncertainty)*r);
  s.habitStrength=clamp(s.habitStrength+(clamp(input.habitUse)-s.habitStrength)*r*.2-r*.002);
  const p=s.personality, reward=clamp(input.reward,-1,1),novelty=clamp(input.novelty),threat=clamp(input.threat),play=clamp(input.play);
  p.curiosity=clamp(p.curiosity+(novelty-.35)*r*.025);
  p.courage=clamp(p.courage+(reward-threat*.5)*r*.018);
  p.playfulness=clamp(p.playfulness+(play-.3)*r*.02);
  p.sociability=clamp(p.sociability+(clamp(input.socialResponse)-.3)*r*.02);
  p.caution=clamp(p.caution+(threat-.2)*r*.025);
  this.lastAction=action;this.events=[];
  if(!visible&&old.confidence>.2)this.events.push("searching-remembered-object");
  if(this.associations[pair]>.3)this.events.push("cause-effect-associated");
  if(s.uncertainty>.7)this.events.push("uncertain-observation");
  if(s.multisensoryFusion>.45)this.events.push("multi-sense-fusion");
  return this.snapshot();
 }
 snapshot(){return {...this.state,personality:{...this.state.personality},map:{...this.map},rememberedObjects:Object.keys(this.objects).length,learnedAssociations:{...this.associations},events:[...this.events]};}
}
