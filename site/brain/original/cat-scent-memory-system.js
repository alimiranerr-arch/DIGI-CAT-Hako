const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const CATEGORIES=new Set(["food","cat_scent","human_scent","plant","outdoor","cleaning_product","smoke_like","unknown"]);
/** Small bounded category-level experience store; not biological olfactory memory. */
export class CatScentMemorySystem{
 constructor(saved={}){this.entries=Array.isArray(saved.entries)?saved.entries.filter(e=>e&&CATEGORIES.has(e.category)).slice(-80).map(e=>({category:e.category,exposures:Math.max(1,Math.floor(clamp(e.exposures,1,100000))),familiarity:clamp(e.familiarity),lastReward:clamp(e.lastReward,-1,1),lastSeen:Math.max(0,Number(e.lastSeen)||0)})):[];this.clock=Math.max(0,Number(saved.clock)||0);this.consolidationCount=Math.max(0,Math.floor(Number(saved.consolidationCount)||0));this.lastCategory="unknown";this.lastRecall=null;
  const recalled=this.entries.reduce((best,e)=>!best||e.lastSeen>best.lastSeen?e:best,null);
  if(recalled){this.lastCategory=recalled.category;this.lastRecall={category:recalled.category,familiarity:recalled.familiarity,exposures:recalled.exposures,lastReward:recalled.lastReward,confidence:recalled.familiarity};}
 }
 update(samples=[],dt=1/60){
  this.clock+=clamp(dt,0,.1);const list=Array.isArray(samples)?samples.slice(0,24):[];let best=null,bestWeight=0;
  for(const s of list){if(!s||typeof s!=="object")continue;if(!CATEGORIES.has(s.category))continue;const category=s.category;const weight=clamp(s.confidence)*clamp(s.intensity);if(weight<=.05)continue;
   let entry=this.entries.find(e=>e.category===category);
   if(!entry){entry={category,exposures:0,familiarity:0,lastReward:0,lastSeen:0};this.entries.push(entry);}
   entry.exposures=Math.min(100000,entry.exposures+1);entry.familiarity=clamp(entry.familiarity+(1-entry.familiarity)*.08*weight);entry.lastSeen=this.clock;
   if(weight>bestWeight){bestWeight=weight;best=entry;}
  }
  this.entries=this.entries.slice(-80);this.lastCategory=best?.category??"unknown";
  this.lastRecall=best?{category:best.category,familiarity:best.familiarity,exposures:best.exposures,lastReward:best.lastReward,confidence:bestWeight}:null;
  return this.snapshot();
 }
 reinforce(category=this.lastCategory,reward=0){
  if(!CATEGORIES.has(category))return false;const entry=this.entries.find(e=>e.category===category);if(!entry)return false;
  entry.lastReward=clamp(reward,-1,1);entry.familiarity=clamp(entry.familiarity+(entry.lastReward>=0?.025:-.035));if(this.lastRecall?.category===category)this.lastRecall={...this.lastRecall,familiarity:entry.familiarity,lastReward:entry.lastReward};return true;
 }
 consolidate(){
  // Sleep-triggered software consolidation: preserve every valid trace and gently
  // stabilize repeatedly encountered or positively reinforced categories.
  for(const entry of this.entries){
   const age=Math.max(0,this.clock-entry.lastSeen);
   const staleness=clamp(age/600);
   const repetitionBonus=Math.min(.004,Math.log1p(entry.exposures)*.0007);
   const rewardBonus=Math.max(0,entry.lastReward)*.003;
   const protectiveBonus=entry.lastReward<0?.0015:0;
   const decay=.0005+staleness*.003;
   entry.familiarity=clamp(entry.familiarity+repetitionBonus+rewardBonus+protectiveBonus-decay);
  }
  this.consolidationCount++;
  const recalled=this.entries.find(e=>e.category===this.lastRecall?.category);
  if(recalled)this.lastRecall={...this.lastRecall,familiarity:recalled.familiarity,lastReward:recalled.lastReward};
  return this.snapshot();
 }
 snapshot(){return Object.freeze({categoryCount:this.entries.length,lastCategory:this.lastCategory,recall:this.lastRecall,entries:this.entries.map(e=>Object.freeze({...e})),clock:this.clock,consolidationCount:this.consolidationCount});}
 exportState(){return {clock:this.clock,consolidationCount:this.consolidationCount,entries:this.entries.map(e=>({...e}))};}
 reset(){this.entries=[];this.clock=0;this.consolidationCount=0;this.lastCategory="unknown";this.lastRecall=null;return this.snapshot();}
}
