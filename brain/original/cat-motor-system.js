// Motor planning and reflex outputs; the renderer decides whether/how to animate them.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const smooth=(a,b,t)=>a+(b-a)*(1-Math.exp(-t));
export class CatMotorSystem{
 constructor(){this.state={gait:"idle",speed:0,turn:0,balance:1,reflex:"none",target:{x:0,z:0},coordination:0};}
 update(action,input={},dt=0){const t=clamp(dt,0,.25);const energy=clamp(input.energy??1),fear=clamp(input.fear),stress=clamp(input.stress),balanceInput=clamp(input.balance??1),obstacle=clamp(input.obstacle),targetX=clamp(input.targetX,-1,1),targetZ=clamp(input.targetZ,-1,1);
 let speed=action==="play"?.72:action==="explore"?.48:action==="eat"?.08:0;speed*=energy*(1-fear*.72)*(1-stress*.25)*(1-obstacle*.85);
 let reflex="none";if(obstacle>.75){speed=Math.min(speed,.12);reflex="avoid-obstacle";}else if(balanceInput<.25){speed*=.25;reflex="recover-balance";}else if(fear>.8){speed*=.55;reflex="freeze-or-retreat";}
 const magnitude=Math.hypot(targetX,targetZ);const turn=magnitude>0?Math.atan2(targetX,targetZ):0;const gait=speed<.035?"idle":speed<.22?"slow-walk":speed<.58?"walk":"run";
 this.state={gait,speed:smooth(this.state.speed,speed,t*8),turn:smooth(this.state.turn,turn,t*6),balance:smooth(this.state.balance,balanceInput,t*4),reflex,target:{x:targetX,z:targetZ},coordination:clamp(balanceInput*(1-stress*.2))};return this.snapshot();}
 snapshot(){return {...this.state,target:{...this.state.target}};}
}
