// Simplified sleep pressure and rest-cycle model; not a veterinary sleep-stage diagnosis.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
export class CatSleepSystem{
 constructor(){this.wakeTime=0;this.sleepTime=0;this.stage="awake";this.cycleTime=0;this.cycles=0;this.pressure=.12;this.lastConsolidation=0;}
 update(action,energy=1,dt=0){const t=clamp(dt,0,.25);if(action==="rest"||energy<.08){this.sleepTime+=t;this.wakeTime=Math.max(0,this.wakeTime-t*.5);this.pressure=clamp(this.pressure-t*.08);this.cycleTime+=t;const phase=this.cycleTime%90;this.stage=phase<12?"drowsy":phase<62?"deep-rest":"REM-like";if(this.cycleTime-this.lastConsolidation>=30){this.lastConsolidation=this.cycleTime;return {consolidate:true,stage:this.stage};}}else{this.wakeTime+=t;this.sleepTime=Math.max(0,this.sleepTime-t*.2);this.pressure=clamp(this.pressure+t*.0008);this.stage="awake";}
 return {consolidate:false,stage:this.stage};}
 snapshot(){return {stage:this.stage,pressure:this.pressure,wakeTime:this.wakeTime,sleepTime:this.sleepTime,cycles:Math.floor(this.cycleTime/90)};}
}
