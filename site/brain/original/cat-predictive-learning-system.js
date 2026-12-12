// DIGI-CAT bounded predictive outcome learning.
// A small reinforcement-style software prototype, not feline biological cognition.
const clamp=(value,min=0,max=1)=>{const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const signed=(value)=>clamp(value,-1,1);
const ACTIONS=new Set(["eat","play","rest","explore"]);
const MAX_RECORDS=64;
const contextKey=(context={})=>{
  const type=String(context.targetType||"none").slice(0,24);
  const distance=clamp(context.distance??1)<.34?"near":clamp(context.distance??1)<.68?"mid":"far";
  const novelty=clamp(context.novelty??0)<.34?"low":clamp(context.novelty??0)<.68?"mid":"high";
  return type+"|"+distance+"|"+novelty;
};
export class CatPredictiveLearningSystem{
  constructor(saved={}){
    this.records=new Map();
    const entries=Array.isArray(saved.records)?saved.records.slice(-MAX_RECORDS):[];
    for(const item of entries){
      if(!item||!ACTIONS.has(item.action)||typeof item.key!=="string")continue;
      this.records.set(item.action+"|"+item.key,{action:item.action,key:item.key,value:signed(item.value),count:clamp(item.count,0,10000),error:signed(item.error)});
    }
    this.state={prediction:0,confidence:0,predictionError:0,recordCount:this.records.size,lastKey:"",lastAction:""};
  }
  predict(action,context={}){
    if(!ACTIONS.has(action))return this.snapshot();
    const key=contextKey(context),record=this.records.get(action+"|"+key);
    this.state={prediction:record?.value??0,confidence:record?clamp(record.count/8):0,predictionError:record?.error??0,recordCount:this.records.size,lastKey:key,lastAction:action};
    return this.snapshot();
  }
  observe(action,reward,context={}){
    if(!ACTIONS.has(action))return this.snapshot();
    const key=contextKey(context),id=action+"|"+key,r=signed(reward);
    const old=this.records.get(id)||{action,key,value:0,count:0,error:0};
    const error=signed(r-old.value),rate=old.count<4?.28:.12;
    old.value=signed(old.value+rate*error);
    old.error=error;
    old.count=Math.min(10000,old.count+1);
    this.records.delete(id);this.records.set(id,old);
    while(this.records.size>MAX_RECORDS)this.records.delete(this.records.keys().next().value);
    this.state={prediction:old.value,confidence:clamp(old.count/8),predictionError:error,recordCount:this.records.size,lastKey:key,lastAction:action};
    return this.snapshot();
  }
  snapshot(){return {...this.state};}
  exportState(){return {records:[...this.records.values()].map(item=>({...item}))};}
  reset(){this.records.clear();this.state={prediction:0,confidence:0,predictionError:0,recordCount:0,lastKey:"",lastAction:""};return this.snapshot();}
}
