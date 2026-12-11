// DIGI-CAT Body Control API
// Shared by Basic (clip-driven) and Advanced (live joint-target) modes.
// The API accepts brain-derived signals; it does not invent emotions or replace the brain.
const clamp=(value,min=-1,max=1)=>{
  const number=Number(value);
  return Number.isFinite(number)?Math.max(min,Math.min(max,number)):0;
};
const smooth=(current,target,dt,rate)=>{
  const amount=1-Math.exp(-Math.max(0,dt)*rate);
  return current+(target-current)*amount;
};
const sideOf=name=>/(left|_l|\.l|\.left)/i.test(name)?-1:
  (/(right|_r|\.r|\.right)/i.test(name)?1:0);

const GROUP_PATTERNS={
  head:/head|skull|cranium/i,
  neck:/neck|cervical/i,
  spine:/spine|back|torso|chest|body/i,
  ears:/ear/i,
  tail:/tail/i,
  frontLegs:/(front|fore|shoulder|upperarm|lowerarm|foreleg|wrist|frontpaw)/i,
  hindLegs:/(hind|rear|backleg|thigh|hip|knee|hock|hindpaw)/i,
  paws:/paw|foot|toe|digit/i,
  jaw:/jaw|mouth/i,
  eyes:/eye|eyelid|eyeball/i,
  whiskers:/whisker|vibrissa/i
};

export class DigicatBodyControlAPI {
  static MODES=Object.freeze({BASIC:"basic",ADVANCED:"advanced"});
  constructor({root=null,actions={},mode="basic",maxAngularSpeed=5}={}){
    if(!Object.values(DigicatBodyControlAPI.MODES).includes(mode))
      throw new RangeError("mode must be 'basic' or 'advanced'");
    this.root=root;
    this.actions=actions;
    this.mode=mode;
    this.maxAngularSpeed=Math.max(.1,Number(maxAngularSpeed)||5);
    this.bones=[];
    this.byName=new Map();
    this.targets=new Map();
    this.current=new Map();
    this.lastClip=null;
    this.activeBasicAction=null;
    this.lastSignals={};
    if(root)this.bind(root);
  }
  bind(root){
    if(!root||typeof root.traverse!=="function")
      throw new TypeError("root must be a Three.js Object3D");
    this.root=root;this.bones=[];this.byName.clear();this.targets.clear();this.current.clear();
    root.traverse(object=>{
      if(!object.isBone)return;
      const name=String(object.name||"bone");
      const entry={bone:object,name,base:object.rotation.clone(),group:this.classify(name)};
      this.bones.push(entry);
      this.byName.set(name.toLowerCase(),entry);
      this.targets.set(name.toLowerCase(),{x:0,y:0,z:0});
      this.current.set(name.toLowerCase(),{x:0,y:0,z:0});
    });
    return this.getRigReport();
  }
  classify(name){
    const groups=[];
    for(const [group,pattern] of Object.entries(GROUP_PATTERNS))
      if(pattern.test(name))groups.push(group);
    return groups;
  }
  getRigReport(){
    const counts=Object.fromEntries(Object.keys(GROUP_PATTERNS).map(group=>
      [group,this.bones.filter(entry=>entry.group.includes(group)).length]));
    return Object.freeze({boneCount:this.bones.length,groups:Object.freeze(counts),
      controllable:this.bones.length>0,unclassified:this.bones.filter(entry=>!entry.group.length).map(entry=>entry.name)});
  }
  setMode(mode){
    if(!Object.values(DigicatBodyControlAPI.MODES).includes(mode))
      throw new RangeError("Unknown DIGI-CAT body mode: "+mode);
    this.mode=mode;
    if(mode===DigicatBodyControlAPI.MODES.BASIC){
      this.resetTargets();
      for(const entry of this.bones)entry.bone.rotation.copy?.(entry.base);
      for(const entry of this.bones)if(!entry.bone.rotation.copy)entry.bone.rotation.set(entry.base.x,entry.base.y,entry.base.z,entry.base.order);
    }
    return this.mode;
  }
  resetTargets(){
    for(const key of this.targets.keys())this.targets.set(key,{x:0,y:0,z:0});
  }
  setJointTarget(boneName,rotation={}){
    if(this.mode!==DigicatBodyControlAPI.MODES.ADVANCED)
      return {accepted:false,reason:"advanced-mode-required"};
    const key=String(boneName||"").toLowerCase();
    const entry=this.byName.get(key);
    if(!entry)return {accepted:false,reason:"unknown-joint",joint:boneName};
    const target={x:clamp(rotation.x),y:clamp(rotation.y),z:clamp(rotation.z)};
    this.targets.set(key,target);
    return {accepted:true,joint:entry.name,target:Object.freeze({...target})};
  }
  setGroupTarget(group,rotation={}){
    if(this.mode!==DigicatBodyControlAPI.MODES.ADVANCED)
      return {accepted:0,rejected:1,reason:"advanced-mode-required"};
    if(!Object.hasOwn(GROUP_PATTERNS,group))
      return {accepted:0,rejected:1,reason:"unknown-joint-group"};
    let accepted=0;
    for(const entry of this.bones){
      if(!entry.group.includes(group))continue;
      const side=sideOf(entry.name)||1;
      const target={x:clamp(rotation.x),y:clamp(rotation.y)*side,z:clamp(rotation.z)*side};
      this.targets.set(entry.name.toLowerCase(),target);accepted++;
    }
    return {accepted,rejected:0,group};
  }
  // Maps existing brain outputs to joint targets. Values are normalized to [-1, 1].
  applyBrainSignals(signals={},dt=1/60){
    this.lastSignals={...signals};
    if(this.mode===DigicatBodyControlAPI.MODES.BASIC){
      const clip=this.playBasicClip(signals);
      this.lastClip=clip;
      return {mode:this.mode,clip,applied:false,reason:clip?"clip-playing":"no-matching-clip"};
    }
    const fear=clamp(signals.fear),curiosity=clamp(signals.curiosity);
    const alert=clamp(signals.alertness??signals.soundOrienting);
    const play=clamp(signals.playfulness),groom=clamp(signals.grooming);
    const sound=clamp(signals.soundDirection);
    const look=clamp(signals.lookDirection);
    this.setGroupTarget("head",{x:clamp((signals.headPitch??0)+fear*.18+groom*.12),y:clamp(look*.65+sound*.3),z:clamp(signals.headTilt??0)});
    this.setGroupTarget("neck",{x:clamp(fear*.12+curiosity*.08),y:clamp(look*.3+sound*.2),z:0});
    this.setGroupTarget("ears",{x:clamp(alert*.22+fear*.16),y:clamp(sound*.25),z:clamp(alert*.18)});
    this.setGroupTarget("tail",{x:clamp(play*.35-fear*.22),y:clamp(signals.tailYaw??0),z:clamp(fear*.28)});
    this.setGroupTarget("spine",{x:clamp(signals.bodyPitch??0),y:clamp(signals.bodyYaw??0),z:clamp(play*.08)});
    this.setGroupTarget("frontLegs",{x:clamp(signals.frontLegFlex??play*.12),y:0,z:clamp(signals.frontLegSpread??0)});
    this.setGroupTarget("hindLegs",{x:clamp(signals.hindLegFlex??play*.1),y:0,z:clamp(signals.hindLegSpread??0)});
    this.setGroupTarget("paws",{x:clamp(signals.pawFlex??0),y:0,z:0});
    this.setGroupTarget("jaw",{x:clamp(signals.jawOpen??0),y:0,z:0});
    this.setGroupTarget("eyes",{x:clamp(signals.eyePitch??0),y:clamp(signals.eyeYaw??look),z:0});
    this.setGroupTarget("whiskers",{x:clamp(signals.whiskerForward??curiosity*.3),y:0,z:clamp(signals.whiskerSpread??fear*.2)});
    this.update(dt);
    return {mode:this.mode,clip:null,applied:true,boneCount:this.bones.length};
  }
  playBasicClip(signals={},fadeDuration=.2){
    const selected=this.selectBasicClip(signals);
    if(!selected)return null;
    const action=this.actions[selected];
    if(!action||typeof action.play!=="function")return selected;
    if(this.activeBasicAction!==action){
      if(this.activeBasicAction?.fadeOut)this.activeBasicAction.fadeOut(fadeDuration);
      if(action.reset)action.reset();
      if(action.fadeIn)action.fadeIn(fadeDuration);
      action.play();
      this.activeBasicAction=action;
    }
    return selected;
  }
  selectBasicClip(signals={}){
    const names=Object.keys(this.actions);
    if(!names.length)return null;
    const find=patterns=>names.find(name=>patterns.some(pattern=>pattern.test(name.toLowerCase())));
    if(signals.sleeping||(signals.action==="rest"&&!signals.moving))return find([/sleep/,/lie/,/rest/])||find([/idle/,/stand/]);
    if(signals.eating||(signals.action==="eat"&&!signals.moving))return find([/eat/,/drink/])||find([/idle/,/stand/]);
    if(signals.fear>0.55)return find([/fear/,/scared/,/alert/])||find([/idle/,/stand/]);
    if(signals.playfulness>0.55||signals.action==="play")return find([/play/,/jump/,/pounce/])||find([/idle/,/stand/]);
    if(signals.moving)return find([/walk/,/run/])||find([/idle/,/stand/]);
    if(signals.curiosity>0.55)return find([/look/,/inspect/,/curious/])||find([/idle/,/stand/]);
    return find([/idle/,/stand/])||names[0];
  }
  update(dt=1/60){
    if(this.mode!==DigicatBodyControlAPI.MODES.ADVANCED)return 0;
    const delta=Math.max(0,Math.min(.1,Number(dt)||0));
    let updated=0;
    for(const entry of this.bones){
      const key=entry.name.toLowerCase(),target=this.targets.get(key),current=this.current.get(key);
      const next={
        x:smooth(current.x,target.x,delta,this.maxAngularSpeed),
        y:smooth(current.y,target.y,delta,this.maxAngularSpeed),
        z:smooth(current.z,target.z,delta,this.maxAngularSpeed)
      };
      this.current.set(key,next);
      // Add bounded offsets to the model's authored rest pose.
      entry.bone.rotation.set(entry.base.x+next.x*.55,entry.base.y+next.y*.55,entry.base.z+next.z*.55,entry.bone.rotation.order);
      updated++;
    }
    return updated;
  }
  getState(){
    return Object.freeze({mode:this.mode,rig:this.getRigReport(),lastClip:this.lastClip,
      pendingTargets:this.targets.size,signals:Object.freeze({...this.lastSignals})});
  }
}
