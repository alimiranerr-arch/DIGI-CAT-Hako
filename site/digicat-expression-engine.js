// DIGI-CAT facial expression and non-contact reflex layer.
// Drives authored facial morph targets when a model provides them.
// It does not fabricate anatomy or claim expressions are scientifically validated.
const clamp=(value,min=0,max=1)=>{
  const number=Number(value);
  return Number.isFinite(number)?Math.max(min,Math.min(max,number)):0;
};
const smooth=(current,target,dt,rate=10)=>{
  const amount=1-Math.exp(-Math.max(0,dt)*rate);
  return current+(target-current)*amount;
};
const CHANNEL_PATTERNS=Object.freeze({
  eyesWide:[/eye.*wide/i,/wide.*eye/i,/surpris/i,/alert.*eye/i],
  eyesNarrow:[/squint/i,/eye.*narrow/i,/narrow.*eye/i],
  blink:[/blink/i,/eye.*close/i,/close.*eye/i],
  mouthOpen:[/mouth.*open/i,/open.*mouth/i,/jaw.*open/i],
  whiskersForward:[/whisker.*forward/i,/forward.*whisker/i,/vibrissa.*forward/i],
  whiskersBack:[/whisker.*back/i,/back.*whisker/i,/vibrissa.*back/i]
});
const channelTargets=(signals,reflex)=>{
  const fear=clamp(signals.fear),curiosity=clamp(signals.curiosity);
  const alert=clamp(signals.alertness);
  const relaxed=signals.relaxed==null?Math.max(0,1-Math.max(fear,alert)):clamp(signals.relaxed);
  return {
    eyesWide:clamp(Math.max(fear*.72,alert*.55,reflex)),
    eyesNarrow:clamp(relaxed*.24),
    blink:clamp(signals.blink),
    mouthOpen:clamp(Math.max(signals.mouthOpen||0,reflex*.08)),
    whiskersForward:clamp(Math.max(curiosity*.55,signals.whiskerForward||0)),
    whiskersBack:clamp(fear*.35)
  };
};
export class DigicatExpressionEngine {
  constructor({root=null,smoothing=12,reflexDecay=.22}={}){
    this.root=null;this.smoothing=Math.max(.1,Number(smoothing)||12);
    this.reflexDecay=Math.max(.05,Number(reflexDecay)||.22);
    this.targets=new Map();this.current=new Map();this.base=new Map();
    this.reflex=0;this.previousStartle=0;this.lastSignals={};this.manualOverrides={};
    if(root)this.bind(root);
  }
  bind(root){
    if(!root||typeof root.traverse!=="function")throw new TypeError("root must be a Three.js Object3D");
    this.root=root;this.targets.clear();this.current.clear();this.base.clear();
    root.traverse(object=>{
      const dictionary=object.morphTargetDictionary,influences=object.morphTargetInfluences;
      if(!dictionary||!Array.isArray(influences))return;
      for(const [name,index] of Object.entries(dictionary)){
        if(!Number.isInteger(index)||index<0||index>=influences.length)continue;
        const key=String(name).toLowerCase();
        const item={object,index,name:String(name),channels:Object.entries(CHANNEL_PATTERNS)
          .filter(([,patterns])=>patterns.some(pattern=>pattern.test(key))).map(([channel])=>channel)};
        if(!item.channels.length)continue;
        const id=object.uuid?object.uuid+":"+index:String(this.base.size);
        this.base.set(id,clamp(influences[index],-1,1));
        this.targets.set(id,{...item,id});
        this.current.set(id,0);
      }
    });
    return this.getReport();
  }
  setExpression(channel,intensity){\n    if(!Object.hasOwn(CHANNEL_PATTERNS,channel))throw new RangeError("Unknown facial expression channel: "+channel);\n    this.manualOverrides[channel]=clamp(intensity);\n    return this.getState();\n  }\n  clearExpressions(){this.manualOverrides={};return this.getState();}\n  update(signals={},dt=1/60){
    const delta=Math.max(0,Math.min(.1,Number(dt)||0));
    const startle=clamp(signals.startle);
    if(startle>=.55&&this.previousStartle<.55)this.reflex=1;
    this.previousStartle=startle;
    this.reflex=Math.max(startle*.25,this.reflex*Math.exp(-delta/this.reflexDecay));
    this.lastSignals={...signals};
    const channels={...channelTargets(signals,this.reflex),...this.manualOverrides};
    let updated=0;
    for(const [id,item] of this.targets){
      const target=item.channels.reduce((value,channel)=>Math.max(value,channels[channel]||0),0);
      const current=smooth(this.current.get(id)||0,target,delta,this.smoothing);
      this.current.set(id,current);
      const base=this.base.get(id)||0;
      item.object.morphTargetInfluences[item.index]=clamp(base+(1-base)*current,-1,1);
      updated++;
    }
    return {updated,reflex:this.reflex,channels:Object.freeze({...channels})};
  }
  getReport(){
    const channels=Object.fromEntries(Object.keys(CHANNEL_PATTERNS).map(key=>[key,0]));
    for(const item of this.targets.values())for(const channel of item.channels)channels[channel]++;
    return Object.freeze({morphTargetCount:this.targets.size,channels:Object.freeze(channels),
      supported:this.targets.size>0,unmappedNote:this.targets.size?null:"Modelde tanınan yüz morph target bulunamadı; yüz rig'i ayrıca eşlenmeli."});
  }
  getState(){
    return Object.freeze({report:this.getReport(),reflex:this.reflex,signals:Object.freeze({...this.lastSignals}),manualOverrides:Object.freeze({...this.manualOverrides})});
  }
}
