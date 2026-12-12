// DIGI-CAT life experience systems (Parts 41–50).
// A compact game-state model; not a biological sleep, dream, or cognition model.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,r)=>clamp(a+(b-a)*clamp(r));
export class CatLifeExperienceSystems{
 constructor(saved={}){
  this.clock=0;this.hour=clamp(saved.hour??8,0,23.99)*1;this.lastRoutineEvent="";this.lastManipulation=false;this.lastPerson="";this.routines=saved.routines&&typeof saved.routines==="object"?saved.routines:{};
  this.interactions=saved.interactions&&typeof saved.interactions==="object"?saved.interactions:{};
  this.people=saved.people&&typeof saved.people==="object"?saved.people:{};
  this.history=Array.isArray(saved.history)?saved.history.slice(-100):[];
  this.dreams=Array.isArray(saved.dreams)?saved.dreams.slice(-20):[];
  this.chain=[];this.lastEvent="";this.state={dreamActivity:0,timeAwareness:0,routineLearning:0,objectManipulation:0,communicationLoop:0,explorationStrategy:0,stressRecovery:0,personContext:0,behaviorChaining:0,development:0,scentExperience:0,scentFamiliarity:0,scentRewardAssociation:0,dayPhase:"morning"};
 }
 update(input={},dt=1/60){
  const s=this.state,r=clamp(dt*1.8),advance=clamp(input.timeScale??1,0,100);
  this.clock+=Math.max(0,Number(dt)||0);
  if(Number.isFinite(Number(input.hour)))this.hour=((Number(input.hour)%24)+24)%24;
  else this.hour=(this.hour+Math.max(0,Number(dt)||0)*advance/3600)%24;
  const h=this.hour;s.dayPhase=h<5?"night":h<11?"morning":h<17?"afternoon":h<21?"evening":"night";
  const event=String(input.event||"");
  if(event&&event!==this.lastEvent){
   this.history.push({event,hour:h,person:String(input.personId||"unknown"),reward:clamp(input.reward,-1,1)});
   if(this.history.length>100)this.history.shift();
   this.lastEvent=event;
  }
  const bucket=Math.floor(h);
  const routineKey=String(input.routineEvent||"");
  if(routineKey&&routineKey!==this.lastRoutineEvent){this.lastRoutineEvent=routineKey;const old=this.routines[routineKey]||{count:0,hours:[]};old.count=Math.min(10000,old.count+1);old.hours.push(bucket);if(old.hours.length>30)old.hours.shift();this.routines[routineKey]=old;}
  const hours=Object.values(this.routines).flatMap(v=>v.hours||[]);
  s.routineLearning=clamp(Object.values(this.routines).reduce((n,v)=>n+Math.min(10,v.count||0),0)/40);
  s.timeAwareness=clamp(hours.length/12);
  const sleeping=!!input.sleeping;
  s.dreamActivity=smooth(s.dreamActivity,sleeping?clamp(input.sleepDepth??.5)*clamp(this.history.length/12):0,r);
  if(sleeping&&s.dreamActivity>.45&&this.dreams.at(-1)?.sourceEvent!==this.history.at(-1)?.event){
   this.dreams.push({sourceEvent:this.history.at(-1)?.event||"recent-experience",createdAt:this.clock,activity:s.dreamActivity});
   if(this.dreams.length>20)this.dreams.shift();
  }
  const object=String(input.objectId||"object");
  if(input.manipulation&&!this.lastManipulation){const old=this.interactions[object]||{touches:0,success:0};old.touches=Math.min(10000,old.touches+1);old.success=clamp(old.success+(clamp(input.manipulationSuccess)-old.success)*r);this.interactions[object]=old;}
  this.lastManipulation=!!input.manipulation;
  s.objectManipulation=clamp(Object.values(this.interactions).reduce((n,v)=>n+Math.min(v.touches,5),0)/20);
  const comm=clamp(input.communicationResponse);
  s.communicationLoop=smooth(s.communicationLoop,comm,r);
  s.explorationStrategy=smooth(s.explorationStrategy,clamp(input.safeExploration)*(1-clamp(input.uncertainty)),r);
  s.stressRecovery=smooth(s.stressRecovery,clamp(input.safe?1-clamp(input.stress):0),r);
  const person=String(input.personId||"unknown");
  if(person!=="unknown"&&(input.personPresent||input.personEvent)){
   const p=this.people[person]||{encounters:0,familiarity:0,lastEvent:""};
   if(input.personPresent&&this.lastPerson!==person)p.encounters=Math.min(10000,p.encounters+1);
   if(input.personPresent)this.lastPerson=person;else if(this.lastPerson===person)this.lastPerson="";
   p.familiarity=smooth(p.familiarity,clamp(input.personFamiliarity??(p.encounters/10)),r);
   if(input.personEvent)p.lastEvent=String(input.personEvent);
   this.people[person]=p;
  }
  s.personContext=clamp(Object.keys(this.people).length/5);
  const action=String(input.action||"idle");
  if(action!=="idle"&&action!==this.chain.at(-1)){this.chain.push(action);if(this.chain.length>8)this.chain.shift();}
  s.behaviorChaining=clamp(this.chain.length/5);
  s.scentExperience=clamp((Number(input.scentCategoryCount)||0)/8);
  s.scentFamiliarity=smooth(s.scentFamiliarity,clamp(input.scentFamiliarity??0),r);
  s.scentRewardAssociation=smooth(s.scentRewardAssociation,clamp(((Number(input.scentReward)||0)+1)/2),r);
  const reward=clamp(input.reward,-1,1);
  s.development=clamp((this.history.length/100)*.32+Object.keys(this.routines).length/10*.23+Object.keys(this.interactions).length/10*.18+Object.keys(this.people).length/10*.17+s.scentExperience*.1);
  return this.snapshot();
 }
 snapshot(){return {...this.state,hour:this.hour,routines:Object.fromEntries(Object.entries(this.routines).map(([k,v])=>[k,{count:v.count,hours:[...v.hours]}])),dreams:this.dreams.map(v=>({...v})),interactionCount:Object.keys(this.interactions).length,interactions:Object.fromEntries(Object.entries(this.interactions).map(([k,v])=>[k,{...v}])),people:Object.fromEntries(Object.entries(this.people).map(([k,v])=>[k,{...v}])),recentHistory:this.history.slice(-12).map(v=>({...v})),behaviorChain:[...this.chain]};}
 exportState(){return {hour:this.hour,routines:this.routines,interactions:this.interactions,people:this.people,history:this.history.slice(-100),dreams:this.dreams.slice(-20)};}
}
