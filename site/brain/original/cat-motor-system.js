// Semantic locomotion planning and simulated gait timing.
// A renderer may consume these bounded outputs; this module never writes bones.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));

export class CatMotorSystem {
  constructor() {
    this.phase = 0;
    this.lastFootfall = 0;
    this.state = {
      gait:"idle", speed:0, turn:0, balance:1, reflex:"none",
      target:{x:0,z:0}, coordination:0, cadence:0, stride:0,
      gaitPhase:0, stancePhase:0, footfall:false, support:"stable",
      recovery:0, acceleration:0
    };
  }

  update(action,input={},dt=0) {
    const t=clamp(dt,0,.25);
    const energy=clamp(input.energy??1), fear=clamp(input.fear),
      stress=clamp(input.stress), balanceInput=clamp(input.balance??1),
      obstacle=clamp(input.obstacle), targetX=clamp(input.targetX,-1,1),
      targetZ=clamp(input.targetZ,-1,1);
    const bodyTilt=clamp(input.bodyTilt??0);
    const angularMotion=clamp(input.angularMotion??0);
    const outcomePrediction=Math.max(-1,Math.min(1,Number(input.outcomePrediction)||0));
    const predictionConfidence=clamp(input.predictionConfidence??0);
    const targetConfidence=clamp(input.targetConfidence??0);

    let speed=action==="play"?.72:action==="explore"?.48:action==="eat"?.08:0;
    speed*=energy*(1-fear*.72)*(1-stress*.25)*(1-obstacle*.85);
    // Learned outcomes can gently tune approach speed, never override safety reflexes.
    speed*=1+outcomePrediction*predictionConfidence*.12;
    let reflex="none";
    if(obstacle>.75){speed=Math.min(speed,.12);reflex="avoid-obstacle";}
    else if(balanceInput<.25 || bodyTilt>.8 || angularMotion>.85){
      speed*=.25;reflex="recover-balance";
    } else if(fear>.8){speed*=.55;reflex="freeze-or-retreat";}

    const magnitude=Math.hypot(targetX,targetZ);
    const turn=magnitude>0?Math.atan2(targetX,targetZ):0;
    const gait=speed<.035?"idle":speed<.22?"slow-walk":speed<.58?"walk":"run";
    const previousSpeed=this.state.speed;
    const smoothedSpeed=smooth(previousSpeed,speed,t*8);
    const recovering=reflex==="recover-balance";
    const recovery=smooth(this.state.recovery,recovering?1:0,t*5);
    const stability=clamp(balanceInput*(1-bodyTilt*.45)*(1-angularMotion*.25));
    const cadence=smoothedSpeed===0?0:clamp(smoothedSpeed*2.4,0,1);
    const stride=clamp(smoothedSpeed*.72,0,.72);
    const oldCycle=Math.floor(this.phase);
    this.phase=(this.phase+cadence*t*2.2)%1;
    const footfall=this.phase<.5 && this.lastFootfall>=.5;
    this.lastFootfall=this.phase;

    this.state={
      gait, speed:smoothedSpeed, turn:smooth(this.state.turn,turn,t*6),
      balance:smooth(this.state.balance,stability,t*4), reflex,
      target:{x:targetX,z:targetZ}, targetConfidence,
      learnedOutcome:{prediction:outcomePrediction,confidence:predictionConfidence},
      coordination:clamp(stability*(1-stress*.2)*(1-recovery*.35)),
      cadence, stride, gaitPhase:this.phase,
      stancePhase:this.phase<.62?this.phase/.62:(this.phase-.62)/.38,
      footfall, support:recovering?"recovering":stability<.55?"cautious":"stable",
      recovery, acceleration:t>0?(smoothedSpeed-previousSpeed)/t:0
    };
    return this.snapshot();
  }

  snapshot() {
    return {...this.state,target:{...this.state.target}};
  }
}
