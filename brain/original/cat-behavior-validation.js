// Reproducible qualitative behavior checks grounded in broad domestic-cat ethogram categories.
// This is a software regression benchmark, not a trained classifier or empirical validation dataset.
export const CAT_BEHAVIOR_VALIDATION_SCENARIOS=Object.freeze([
  Object.freeze({id:"food-seeking",label:"Food-seeking / feeding",expected:"eat",state:{hunger:100,energy:80,curiosity:20,stress:5},near:{food:1,toy:0,rest:.1,novelty:.05},stimuli:{visual:.7,smell:.9}}),
  Object.freeze({id:"object-play",label:"Play / learning",expected:"play",state:{hunger:5,energy:95,curiosity:100,stress:5},near:{food:0,toy:1,rest:0,novelty:.8},stimuli:{visual:.9,touch:.3}}),
  Object.freeze({id:"resting",label:"Rest / sleep",expected:"rest",state:{hunger:5,energy:5,curiosity:10,stress:10},near:{food:0,toy:0,rest:1,novelty:0},stimuli:{visual:.05,sound:.02}}),
  Object.freeze({id:"safe-exploration",label:"Orientation / exploration",expected:"explore",state:{hunger:5,energy:95,curiosity:100,stress:0},near:{food:0,toy:0,rest:0,novelty:1,safe:1,mapConfidence:.7},stimuli:{visual:.8,smell:.5}})
]);

export function runCatBehaviorValidation(BrainClass){
  if(typeof BrainClass!=="function")throw new TypeError("BrainClass must be a constructor");
  const results=CAT_BEHAVIOR_VALIDATION_SCENARIOS.map(scenario=>{
    const brain=new BrainClass();
    const actual=brain.step(1/30,scenario.state,{...scenario.near},{...scenario.stimuli});
    const scores=brain.snapshot().scores;
    const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    return {id:scenario.id,label:scenario.label,expected:scenario.expected,actual,passed:actual===scenario.expected,margin:Number(((ranked[0]?.[1]??0)-(ranked[1]?.[1]??0)).toFixed(5))};
  });
  return {passed:results.filter(x=>x.passed).length,total:results.length,passRate:results.length?results.filter(x=>x.passed).length/results.length:0,results,scope:"Four deterministic software scenarios mapped to broad ethogram categories; not measured animal data, population norms, or proof of biological fidelity."};
}
