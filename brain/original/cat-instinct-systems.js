// DIGI-CAT instinct and advanced behavior systems (Parts 11–20).
// Inputs are normalized game signals; this is a behavioral prototype, not a biological model.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(old,next,rate)=>clamp(old+(clamp(next)-old)*clamp(rate,0,1));

export class CatInstinctSystems {
  constructor(){
    this.state={
      hunting:{target:0,stalk:0,chase:0,pounce:0,capture:0,phase:"idle"},
      whiskers:{proximity:0,clearance:1,contact:false},
      sound:{intensity:0,direction:"none",familiarity:0,orienting:0},
      grooming:{need:.15,activity:0,phase:"idle"},
      social:{ownerRecognition:0,familiarRecognition:0,bond:0,separation:0},
      communication:{meow:0,purr:0,hiss:0,tail:0,ear:0},
      scent:{novelty:0,familiarity:0,foodCue:0,trail:0},
      spatial:{mapConfidence:0,distance:0,jumpReadiness:0,routeMemory:0},
      territory:{familiarity:0,markingNeed:0,scratchNeed:0,intrusion:0},
      threatPain:{pain:0,threat:0,avoidance:0,safeSeeking:0}
    };
    this.events=[];
  }
  update(input={},dt=1/60){
    const s=this.state, rate=clamp(dt*4,0,1);
    const hunting=s.hunting, h=input.hunting||{};
    hunting.target=smooth(hunting.target,h.target??input.prey??0,rate);
    hunting.stalk=smooth(hunting.stalk,h.stalk??(hunting.target*.65),rate);
    hunting.chase=smooth(hunting.chase,h.chase??(hunting.target*(h.moving??.5)),rate);
    hunting.pounce=smooth(hunting.pounce,h.pounce??0,rate);
    hunting.capture=smooth(hunting.capture,h.capture??0,rate);
    hunting.phase=hunting.capture>.65?"capture":hunting.pounce>.55?"pounce":hunting.chase>.45?"chase":hunting.stalk>.35?"stalk":"idle";

    const w=input.whiskers||{};
    s.whiskers.proximity=smooth(s.whiskers.proximity,w.proximity??input.proximity??0,rate);
    s.whiskers.clearance=smooth(s.whiskers.clearance,w.clearance??(1-s.whiskers.proximity),rate);
    s.whiskers.contact=s.whiskers.proximity>.82;

    const a=input.auditory||{};
    s.sound.intensity=smooth(s.sound.intensity,a.intensity??input.sound??0,rate);
    s.sound.direction=["left","right","front","behind","above","below","none"].includes(a.direction)?a.direction:"none";
    s.sound.familiarity=smooth(s.sound.familiarity,a.familiarity??0,rate);
    s.sound.orienting=smooth(s.sound.orienting,s.sound.intensity*(1-s.sound.familiarity*.25),rate);

    const g=input.grooming||{};
    s.grooming.need=smooth(s.grooming.need,g.need??(input.dirty??0),rate*.25);
    s.grooming.activity=smooth(s.grooming.activity,g.active??0,rate);
    s.grooming.phase=s.grooming.activity>.6?"grooming":s.grooming.need>.65?"seeking-groom":"idle";

    const social=input.social||{};
    s.social.ownerRecognition=smooth(s.social.ownerRecognition,social.owner??0,rate);
    s.social.familiarRecognition=smooth(s.social.familiarRecognition,social.familiar??0,rate);
    s.social.bond=smooth(s.social.bond,social.bond??s.social.ownerRecognition*.5,rate*.2);
    s.social.separation=smooth(s.social.separation,social.separation??0,rate);

    const c=input.communication||{};
    for(const key of ["meow","purr","hiss","tail","ear"])s.communication[key]=smooth(s.communication[key],c[key]??0,rate);

    const smell=input.scent||{};
    s.scent.novelty=smooth(s.scent.novelty,smell.novelty??input.smell??0,rate);
    s.scent.familiarity=smooth(s.scent.familiarity,smell.familiarity??0,rate);
    s.scent.foodCue=smooth(s.scent.foodCue,smell.food??0,rate);
    s.scent.trail=smooth(s.scent.trail,smell.trail??0,rate);

    const nav=input.spatial||{};
    s.spatial.mapConfidence=smooth(s.spatial.mapConfidence,nav.mapConfidence??0,rate);
    s.spatial.distance=smooth(s.spatial.distance,nav.distance??0,rate);
    s.spatial.jumpReadiness=smooth(s.spatial.jumpReadiness,nav.jumpReadiness??0,rate);
    s.spatial.routeMemory=smooth(s.spatial.routeMemory,nav.routeMemory??0,rate);

    const territory=input.territory||{};
    s.territory.familiarity=smooth(s.territory.familiarity,territory.familiarity??0,rate);
    s.territory.markingNeed=smooth(s.territory.markingNeed,territory.markingNeed??0,rate);
    s.territory.scratchNeed=smooth(s.territory.scratchNeed,territory.scratchNeed??0,rate);
    s.territory.intrusion=smooth(s.territory.intrusion,territory.intrusion??0,rate);

    const danger=input.threatPain||{};
    s.threatPain.pain=smooth(s.threatPain.pain,danger.pain??0,rate);
    s.threatPain.threat=smooth(s.threatPain.threat,danger.threat??input.threat??0,rate);
    s.threatPain.avoidance=smooth(s.threatPain.avoidance,Math.max(s.threatPain.pain,s.threatPain.threat),rate);
    s.threatPain.safeSeeking=smooth(s.threatPain.safeSeeking,Math.max(s.threatPain.avoidance,s.social.separation*.4),rate);
    this.events=[];
    if(hunting.phase!=="idle")this.events.push("hunting:"+hunting.phase);
    if(s.whiskers.contact)this.events.push("whisker-contact");
    if(s.sound.orienting>.5)this.events.push("orient-to-sound");
    if(s.grooming.phase!=="idle")this.events.push("grooming:"+s.grooming.phase);
    if(s.threatPain.avoidance>.65)this.events.push("avoid-threat-or-pain");
    return this.snapshot();
  }
  snapshot(){
    return {hunting:{...this.state.hunting},whiskers:{...this.state.whiskers},sound:{...this.state.sound},
      grooming:{...this.state.grooming},social:{...this.state.social},communication:{...this.state.communication},
      scent:{...this.state.scent},spatial:{...this.state.spatial},territory:{...this.state.territory},
      threatPain:{...this.state.threatPain},events:[...this.events]};
  }
}
