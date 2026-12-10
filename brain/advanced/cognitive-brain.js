// DIGI-CAT Etap 2 — functional, inspectable cognitive network prototype.
// Inspired by feline neurobiology; NOT a literal feline connectome or brain copy.
export const REGION_LABELS = {
  visual_cortex:"Görsel korteks", auditory_cortex:"İşitsel korteks",
  somatosensory_cortex:"Somatik duyu", olfactory_bulb:"Koku sistemi",
  hippocampus:"Hipokampus / hafıza", amygdala:"Amigdala / önem",
  hypothalamus:"Hipotalamus / ihtiyaç", prefrontal_cortex:"Ön-alan / bağlam",
  basal_ganglia:"Bazal gangliyon / seçim", motor_cortex:"Motor korteks",
  brainstem:"Beyin sapı", sleep_system:"Uyku / pekiştirme"
};
const LINKS = {
 visual_cortex:{hippocampus:.42,amygdala:.18,prefrontal_cortex:.24},
 auditory_cortex:{amygdala:.3,hippocampus:.35,prefrontal_cortex:.22},
 somatosensory_cortex:{motor_cortex:.45,hippocampus:.2,amygdala:.16},
 olfactory_bulb:{hippocampus:.4,hypothalamus:.28,amygdala:.22},
 hippocampus:{prefrontal_cortex:.36,amygdala:.2},
 amygdala:{hypothalamus:.34,brainstem:.25,prefrontal_cortex:.2},
 hypothalamus:{brainstem:.34,basal_ganglia:.3,sleep_system:.2},
 prefrontal_cortex:{basal_ganglia:.42,motor_cortex:.22},
 basal_ganglia:{motor_cortex:.5,brainstem:.2},
 motor_cortex:{somatosensory_cortex:.18},
 brainstem:{sleep_system:.15},
 sleep_system:{hippocampus:.25,prefrontal_cortex:.12}
};
const ACTIONS=["eat","play","rest","explore"];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
class LIF {
 constructor(i){this.v=0;this.refrac=0;this.spikes=0;this.threshold=.88+i*.006;}
 step(current,dt){this.refrac=Math.max(0,this.refrac-dt);if(this.refrac>0)return false;this.v+=(-this.v+Math.max(0,current))*dt/.035;if(this.v>=this.threshold){this.v=0;this.refrac=.025;this.spikes++;return true;}return false;}
}
export class CognitiveCatBrain {
 constructor(){
  this.regions=Object.fromEntries(Object.keys(REGION_LABELS).map(k=>[k,0]));
  this.populations=Object.fromEntries(ACTIONS.map(k=>[k,Array.from({length:24},(_,i)=>new LIF(i))]));
  this.weights={
   eat:{hunger:.9,thirst:.55,food:.85,lowEnergy:0,curiosity:0,stress:0,novelty:0},
   play:{hunger:0,thirst:0,food:0,lowEnergy:-.3,curiosity:.65,stress:-.22,novelty:.08,toy:.8},
   rest:{hunger:0,thirst:0,food:0,lowEnergy:.9,curiosity:0,stress:.35,novelty:0,rest:.55,sleepPressure:.5},
   explore:{hunger:0,thirst:0,food:0,lowEnergy:-.2,curiosity:.7,stress:0,novelty:.55,toy:0,rest:0,sleepPressure:0}
  };
  this.values=Object.fromEntries(ACTIONS.map(k=>[k,0]));
  this.personality={playful:.50,curious:.55,calm:.50,cautious:.25};
  this.personalityRate=.015;
  this.habits={};this.habitRate=.12;
  this.activity=Object.fromEntries(ACTIONS.map(k=>[k,0]));
  this.rates=Object.fromEntries(ACTIONS.map(k=>[k,0]));
  this.spikeTotals=Object.fromEntries(ACTIONS.map(k=>[k,0]));
  this.shortTerm=[];this.longTerm=[];this.lastFeatures={};this.featuresByAction=Object.fromEntries(ACTIONS.map(k=>[k,{}]));this.lastAction="explore";this.homeostasis={thirst:.18,sleepPressure:.12};
  this.sensoryInputs={visual:0,sound:0,touch:0,smell:0};
  this.lastSpikes={};this.lastReward=0;this.lastPredictionError=0;this.acc=0;this.sleepReplay=0;
  this.lastDecision=0;this.lastContext="";
  try{
   const saved=JSON.parse(localStorage.getItem("digicat-brain-v2")||"null");
   if(saved&&saved.version===2){this.weights=saved.weights||this.weights;this.values=saved.values||this.values;this.longTerm=(saved.longTerm||[]).slice(-400);this.personality={...this.personality,...(saved.personality||{})};this.habits=saved.habits||{};}
  }catch(_){}
 }
 features(state,near){
  return {hunger:clamp(state.hunger/100),thirst:clamp(this.homeostasis.thirst),
   lowEnergy:1-clamp(state.energy/100),curiosity:clamp(state.curiosity/100),
   stress:clamp(state.stress/100),food:clamp(near.food),toy:clamp(near.toy),
   rest:clamp(near.rest),novelty:clamp(near.novelty??.12),sleepPressure:clamp(this.homeostasis.sleepPressure)};
 }
 contextKey(f){return ["hunger","lowEnergy","curiosity","stress","food","toy"].map(k=>Math.min(3,Math.floor(f[k]*4))).join("-");}
 recallValue(features,action,context){
  const candidates=[];
  for(const memory of this.longTerm){
   if(memory.action!==action)continue;
   let similarity=0;
   if(memory.features&&typeof memory.features==="object"){
    const keys=Object.keys(features).filter(k=>Number.isFinite(memory.features[k]));
    if(!keys.length)continue;
    const distance=keys.reduce((sum,k)=>sum+Math.abs(features[k]-memory.features[k]),0)/keys.length;
    similarity=clamp(1-distance);
   }else similarity=memory.context===context?1:0;
   if(similarity>=.35)candidates.push({similarity,value:Number(memory.value)||0});
  }
  candidates.sort((a,b)=>b.similarity-a.similarity);
  const nearest=candidates.slice(0,8),total=nearest.reduce((sum,m)=>sum+m.similarity*m.similarity,0);
  return total?nearest.reduce((sum,m)=>sum+m.value*m.similarity*m.similarity,0)/total:0;
 }
 recallEmotion(features,action,context){
  const candidates=[];
  for(const memory of this.longTerm){
   if(memory.action!==action)continue;
   let similarity=0;
   if(memory.features&&typeof memory.features==="object"){
    const keys=Object.keys(features).filter(k=>Number.isFinite(memory.features[k]));
    if(!keys.length)continue;
    const distance=keys.reduce((sum,k)=>sum+Math.abs(features[k]-memory.features[k]),0)/keys.length;
    similarity=clamp(1-distance);
   }else similarity=memory.context===context?1:0;
   if(similarity>=.35)candidates.push({similarity,emotion:clamp(Number(memory.emotion??memory.value)||0,-1,1)});
  }
  candidates.sort((a,b)=>b.similarity-a.similarity);
  const nearest=candidates.slice(0,8),total=nearest.reduce((sum,m)=>sum+m.similarity*m.similarity,0);
  return total?nearest.reduce((sum,m)=>sum+m.emotion*m.similarity*m.similarity,0)/total:0;
 }
 habitKey(features,action){return action+"|"+this.contextKey(features);}
 habitBias(features,action){
  const current=this.contextKey(features).split("-").map(Number),candidates=[];
  for(const [key,strength] of Object.entries(this.habits)){
   const split=key.split("|");
   if(split.length!==2||split[0]!==action)continue;
   const stored=split[1].split("-").map(Number);
   if(stored.length!==6||stored.some(v=>!Number.isInteger(v)||v<0||v>3))continue;
   const distance=current.reduce((sum,v,i)=>sum+Math.abs(v-stored[i]),0)/18;
   const similarity=Math.max(0,1-distance);
   if(similarity>=.55&&strength>0)candidates.push({similarity,strength});
  }
  candidates.sort((a,b)=>b.similarity-a.similarity);
  const nearest=candidates.slice(0,12),total=nearest.reduce((sum,m)=>sum+m.similarity*m.similarity,0);
  const recalled=total?nearest.reduce((sum,m)=>sum+m.strength*m.similarity*m.similarity,0)/total:0;
  return .18*recalled*(nearest[0]?.similarity||0);
 }
 updateHabit(features,action,reward){
  const key=this.habitKey(features,action),old=this.habits[key]||0;
  this.habits[key]=clamp(old+this.habitRate*reward);
  const keys=Object.keys(this.habits);
  if(keys.length>256){keys.sort((a,b)=>this.habits[a]-this.habits[b]);delete this.habits[keys[0]];}
 }
 personalityBias(action){
  const p=this.personality;
  return ({play:(p.playful-.5)*.22-p.cautious*.04,
   explore:(p.curious-.5)*.22-p.cautious*.06,
   rest:(p.calm-.5)*.16+p.cautious*.025,eat:0})[action]||0;
 }
 adaptPersonality(action,reward){
  const rate=this.personalityRate,p=this.personality;
  if(action==="play")p.playful=clamp(p.playful+rate*reward);
  else if(action==="explore")p.curious=clamp(p.curious+rate*reward);
  else if(action==="rest")p.calm=clamp(p.calm+rate*reward);
  p.cautious=clamp(p.cautious-rate*reward);
 }
 propagate(f,stimuli={}){
  const old=this.regions;
  const next={
   visual_cortex:Math.max(f.food,f.toy,f.rest,f.novelty,stimuli.visual||0,this.sensoryInputs.visual),
   auditory_cortex:Math.max(old.auditory_cortex*.78,stimuli.sound||0,this.sensoryInputs.sound),
   somatosensory_cortex:Math.max(old.somatosensory_cortex*.78,stimuli.touch||0,this.sensoryInputs.touch),
   olfactory_bulb:Math.max(f.food*.72,stimuli.smell||0,this.sensoryInputs.smell),
   hippocampus:old.hippocampus*.84,
   amygdala:Math.max(f.stress,f.novelty*.34,stimuli.threat||0),
   hypothalamus:Math.max(f.hunger,f.thirst,f.lowEnergy,f.sleepPressure),
   prefrontal_cortex:f.curiosity*.38,
   basal_ganglia:.08,motor_cortex:.04,
   brainstem:Math.max(f.stress*.24,f.lowEnergy*.28),
   sleep_system:Math.max(f.sleepPressure,f.lowEnergy*.5)
  };
  for(const [src,links] of Object.entries(LINKS))for(const [dst,w] of Object.entries(links))next[dst]=(next[dst]||0)+old[src]*w*.18;
  for(const k of Object.keys(next))this.regions[k]=clamp(next[k]);
  for(const k of Object.keys(this.sensoryInputs))this.sensoryInputs[k]*=.72;
 }
 step(dt,state,near,stimuli={}){
  this.acc+=dt;this.homeostasis.thirst=clamp(this.homeostasis.thirst+.00022*dt);this.homeostasis.sleepPressure=clamp(this.homeostasis.sleepPressure+.00013*dt);if(this.lastAction==="rest")this.homeostasis.sleepPressure=clamp(this.homeostasis.sleepPressure-.00048*dt);const f=this.features(state,near);this.lastFeatures=f;this.propagate(f,stimuli);
  const context=this.contextKey(f),currents={};
  for(const action of ACTIONS){
   const w=this.weights[action];
   const assoc=Object.entries(f).reduce((sum,[key,val])=>sum+(w[key]||0)*val,0);
   const recall=this.recallValue(f,action,context);
   const emotion=this.recallEmotion(f,action,context);
   currents[action]=Math.max(0,.12+assoc+this.values[action]*.18+recall*.16+emotion*.10+this.personalityBias(action)+this.habitBias(f,action));
  }
  const count=Object.fromEntries(ACTIONS.map(k=>[k,0]));
  // 10 ms integration substeps; bounded work even on slow devices.
  let steps=0;while(this.acc>=.01&&steps<10){this.acc-=.01;steps++;for(const action of ACTIONS)for(const cell of this.populations[action])if(cell.step(currents[action],.01))count[action]++;}
  for(const action of ACTIONS){
   this.rates[action]=this.rates[action]*.86+(steps?count[action]/(24*steps*.01):0)*.14;
   this.activity[action]=clamp(this.rates[action]/30);
   this.spikeTotals[action]+=count[action];this.lastSpikes[action]=count[action];
  }
  const best=ACTIONS.slice().sort((a,b)=>count[b]-count[a]||currents[b]-currents[a])[0];
  this.lastAction=best;this.lastContext=context;this.featuresByAction[best]={...f};
  this.regions.basal_ganglia=clamp(count[best]/12);
  this.regions.motor_cortex=clamp(currents[best]/2.5);
  if(steps){this.shortTerm.push({context,action:best,features:{...f},at:Date.now()});this.shortTerm=this.shortTerm.slice(-160);}
  return best;
 }
 learn(action,reward){
  const r=clamp(reward,-1,1),f=(this.lastAction===action?this.lastFeatures:this.featuresByAction[action])||this.lastFeatures;if(!f||!Object.keys(f).length)return;
  this.lastReward=r;
  // Dopamine-like reward prediction error: reinforce surprises, not rewards
  // that the brain already predicts reliably.
  const prediction=this.values[action],error=clamp(r-prediction,-1,1);
  this.lastPredictionError=error;
  this.adaptPersonality(action,error);
  this.updateHabit(f,action,error);
  for(const [key,value] of Object.entries(f))this.weights[action][key]=clamp((this.weights[action][key]||0)+.025*error*value,-1,1.5);
  this.values[action]=clamp(prediction+.08*error,-1,1);
  this.longTerm.push({context:this.lastContext,action,value:r,emotion:r,emotionalArousal:Math.abs(r),features:{...f},at:Date.now()});this.longTerm=this.longTerm.slice(-400);
  try{localStorage.setItem("digicat-brain-v2",JSON.stringify({version:2,weights:this.weights,values:this.values,longTerm:this.longTerm,personality:this.personality,habits:this.habits}));}catch(_){}
 }
 stimulate(kind,intensity=.6){
  const key={sound:"auditory_cortex",touch:"somatosensory_cortex",smell:"olfactory_bulb",visual:"visual_cortex"}[kind];
  if(key){const amount=Number.isFinite(intensity)?clamp(intensity):0;if(Object.prototype.hasOwnProperty.call(this.sensoryInputs,kind))this.sensoryInputs[kind]=clamp(this.sensoryInputs[kind]+amount);this.regions[key]=clamp(this.regions[key]+amount);}
 }
 consolidateSleep(){
  const traces=this.shortTerm.slice(-32);
  traces.forEach(t=>this.longTerm.push({...t,value:this.values[t.action]||0,emotion:t.emotion??t.value??this.values[t.action]??0,emotionalArousal:t.emotionalArousal??Math.abs(t.value??0),consolidated:true}));
  this.longTerm=this.longTerm.slice(-400);this.sleepReplay+=traces.length;
  for(const action of ACTIONS)for(const key of Object.keys(this.weights[action]))this.weights[action][key]*=.999;
  try{localStorage.setItem("digicat-brain-v2",JSON.stringify({version:2,weights:this.weights,values:this.values,longTerm:this.longTerm,personality:this.personality,habits:this.habits}));}catch(_){}
  return traces.length;
 }
 snapshot(){return {regions:{...this.regions},activity:{...this.activity},rates:{...this.rates},spikes:{...this.spikeTotals},memories:this.longTerm.length,traces:this.shortTerm.length,replayed:this.sleepReplay,action:this.lastAction,reward:this.lastReward,predictionError:this.lastPredictionError,personality:{...this.personality},habits:Object.keys(this.habits).length,positiveMemories:this.longTerm.filter(m=>(m.emotion??m.value??0)>.1).length,negativeMemories:this.longTerm.filter(m=>(m.emotion??m.value??0)<-.1).length};}
}
