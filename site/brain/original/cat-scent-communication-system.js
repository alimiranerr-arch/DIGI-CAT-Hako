const clamp=(v,min=0,max=1)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;};
const CATEGORIES=new Set(["food","cat_scent","human_scent","plant","outdoor","cleaning_product","smoke_like","unknown"]);
/** Abstract scent-attention and social-odor cue layer; not a chemical or pheromone detector. */
export class CatScentCommunicationSystem{
 constructor({smoothing=.3}={}){this.smoothing=clamp(smoothing,.01,1);this.reset();}
 update(input={},dt=1/60){
  const samples=Array.isArray(input.odorSamples)?input.odorSamples.slice(0,24):[];
  let dominant="unknown",best=0,total=0,novelty=0,food=0,social=0,environment=0,avoidance=0,direction=0;
  for(const sample of samples){
   if(!sample||typeof sample!=="object")continue;
   const category=CATEGORIES.has(sample.category)?sample.category:"unknown";
   const confidence=clamp(sample.confidence),intensity=clamp(sample.intensity),weight=confidence*intensity;
   total+=weight;novelty=Math.max(novelty,clamp(sample.novelty)*confidence);
   if(weight>best){best=weight;dominant=category;direction=clamp(sample.directionX,-1,1);}
   if(category==="food")food=Math.max(food,weight);
   if(category==="cat_scent"||category==="human_scent")social=Math.max(social,weight);
   if(category==="plant"||category==="outdoor")environment=Math.max(environment,weight);
   if(category==="cleaning_product"||category==="smoke_like")avoidance=Math.max(avoidance,weight);
  }
  const olfactory=clamp(input.olfactoryActivity),socialCue=clamp(input.socialScentCue),stress=clamp(input.stress);
  const targets={
   sniffAttention:clamp(Math.max(olfactory,total*.35)),
   investigateCue:clamp(Math.max(novelty,environment*.65,food*.55)),
   foodInterest:clamp(Math.max(food,clamp(input.foodCue))),
   socialRecognitionCue:clamp(Math.max(social,socialCue)),
   familiarityCue:clamp(1-novelty),
   scentMemoryUpdate:clamp(Math.max(novelty*.7,social*.35,food*.25)),
   cheekRubCue:clamp(social*.35*(1-stress*.5)),
   avoidanceCue:clamp(Math.max(avoidance,clamp(input.avoidanceCue))),
   sourceDirectionX:direction
  };
  for(const [key,value] of Object.entries(targets))this.state[key]+=(value-this.state[key])*this.smoothing;
  this.state.sampleCount=samples.length;
  this.state.dominantCategory=dominant;
  this.state.behavior=this.state.avoidanceCue>.55?"avoid-category":this.state.foodInterest>.55?"investigate-food":this.state.socialRecognitionCue>.55?"social-scent-attention":this.state.investigateCue>.45?"investigate-scent":this.state.sniffAttention>.25?"sniff":"neutral";
  return this.snapshot();
 }
 snapshot(){return Object.freeze({...this.state});}
 reset(){this.state={sampleCount:0,dominantCategory:"unknown",behavior:"neutral",sniffAttention:0,investigateCue:0,foodInterest:0,socialRecognitionCue:0,familiarityCue:0,scentMemoryUpdate:0,cheekRubCue:0,avoidanceCue:0,sourceDirectionX:0};return this.snapshot();}
}
