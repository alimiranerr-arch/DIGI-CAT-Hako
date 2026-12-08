// Compact episodic memory, reward association and habit formation layer.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const ACTIONS=["eat","play","rest","explore"];
const similarity=(a={},b={})=>{const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];if(!keys.length)return 0;let d=0;for(const k of keys)d+=Math.abs(clamp(a[k])-clamp(b[k]));return 1-d/keys.length;};
export class CatMemorySystem{
  constructor(){this.episodes=[];this.habits=Object.fromEntries(ACTIONS.map(a=>[a,0]));this.lastRecordedAt=-Infinity;this.lastRecordedAction=null;this.recallState=null;}
  record(action,features={},time=0){
    if(!ACTIONS.includes(action))return null;
    if(action===this.lastRecordedAction&&time-this.lastRecordedAt<1)return null;
    const episode={action,features:{...features},at:time,reward:0,rewarded:false};
    this.episodes.push(episode);if(this.episodes.length>80)this.episodes.shift();
    this.lastRecordedAt=time;this.lastRecordedAction=action;this.habits[action]=clamp(this.habits[action]+.012);
    for(const other of ACTIONS)if(other!==action)this.habits[other]=clamp(this.habits[other]-.003);
    return episode;
  }
  reinforce(action,reward,features={}){
    const r=clamp((Number(reward)+1)/2);
    let target=null;
    for(let i=this.episodes.length-1;i>=0;i--){const e=this.episodes[i];if(e.action===action&&!e.rewarded){target=e;break;}}
    if(!target&&this.episodes.length)target=this.episodes[this.episodes.length-1];
    if(target){target.reward=r*2-1;target.rewarded=true;}
    const match=this.recall(features);
    if(match&&match.action===action)this.habits[action]=clamp(this.habits[action]+.035*r);
    else this.habits[action]=clamp(this.habits[action]-.015*(1-r));
    return target;
  }
  recall(features={}){
    let best=null,bestScore=0;
    for(let i=this.episodes.length-1;i>=0;i--){const e=this.episodes[i];const score=similarity(features,e.features)*(.65+.35*(e.rewarded?clamp((e.reward+1)/2):.5));if(score>bestScore){best=e;bestScore=score;}}
    this.recallState=best?{action:best.action,similarity:bestScore,reward:best.reward}:null;
    return this.recallState;
  }
  consolidate(){
    this.episodes=this.episodes.slice(-80);
    for(const action of ACTIONS)this.habits[action]=clamp(this.habits[action]*.995);
    return this.episodes.length;
  }
  snapshot(){return {episodes:this.episodes.length,habits:{...this.habits},recall:this.recallState,positive:this.episodes.filter(e=>e.rewarded&&e.reward>0).length,negative:this.episodes.filter(e=>e.rewarded&&e.reward<0).length};}
}
