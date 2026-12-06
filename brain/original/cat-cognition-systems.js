// DIGI-CAT higher cognition systems (Parts 21–30).
// A game-facing behavioral model, not evidence of animal consciousness.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,r)=>clamp(a+(clamp(b)-a)*clamp(r,0,1));
export class CatCognitionSystems{
 constructor(){this.state={bodyAwareness:0,problemSolving:0,attention:0,longTermMemory:0,curiosity:0,humanGesture:0,preference:0,expectation:0,socialLearning:0,impulseControl:0};this.focus="none";this.events=[];}
 update(input={},dt=1/60){
  const r=clamp(dt*3,0,1),s=this.state;
  s.bodyAwareness=smooth(s.bodyAwareness,input.bodyAwareness??0,r);
  s.problemSolving=smooth(s.problemSolving,input.problemSolving??0,r);
  const attention=input.attention||{};
  const candidates=[["toy",clamp(attention.toy)],["food",clamp(attention.food)],["owner",clamp(attention.owner)],["novelty",clamp(attention.novelty)]];
  candidates.sort((a,b)=>b[1]-a[1]);this.focus=candidates[0][1]>.12?candidates[0][0]:"none";
  s.attention=smooth(s.attention,candidates[0][1],r);
  s.longTermMemory=smooth(s.longTermMemory,input.longTermMemory??0,r*.25);
  s.curiosity=smooth(s.curiosity,input.curiosity??0,r);
  s.humanGesture=smooth(s.humanGesture,input.humanGesture??0,r);
  s.preference=smooth(s.preference,input.preference??0,r*.5);
  s.expectation=smooth(s.expectation,input.expectation??0,r);
  s.socialLearning=smooth(s.socialLearning,input.socialLearning??0,r*.2);
  s.impulseControl=smooth(s.impulseControl,input.impulseControl??.5,r);
  this.events=[];
  if(s.problemSolving>.55)this.events.push("problem-solving-engaged");
  if(s.attention>.5)this.events.push("attention:"+this.focus);
  if(s.expectation>.55)this.events.push("unexpected-outcome");
  if(s.socialLearning>.5)this.events.push("social-observation");
  if(s.impulseControl>.7)this.events.push("response-inhibition");
  return this.snapshot();
 }
 snapshot(){return {...this.state,focus:this.focus,events:[...this.events]};}
}
