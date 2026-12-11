// Empirical feline behavior validation pipeline.
// Accepts independently annotated observations; never labels synthetic fixtures as animal data.
const ACTIONS=["eat","play","rest","explore"];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=(v)=>typeof v==="number"&&Number.isFinite(v);
const REQUIRED_META=["sourceTitle","sourceUrl","license","observationMethod","observer"];
const INPUT_FIELDS={
  state:{hunger:[0,100],energy:[0,100],curiosity:[0,100],stress:[0,100]},
  near:{food:[0,1],toy:[0,1],rest:[0,1],novelty:[0,1],safe:[0,1],threat:[0,1],mapConfidence:[0,1]},
  stimuli:{visual:[0,1],sound:[0,1],touch:[0,1],smell:[0,1],balance:[0,1]}
};
function validateInputGroup(value,schema,path,errors){
  if(!value||typeof value!=="object"||Array.isArray(value)){errors.push(path+" must be an object");return;}
  for(const [key,[min,max]] of Object.entries(schema)){
    if(value[key]===undefined)continue;
    if(!finite(value[key])||value[key]<min||value[key]>max)errors.push(path+"."+key+" must be between "+min+" and "+max);
  }
}
export function validateCatObservationDataset(dataset){
  const errors=[],warnings=[];
  if(!dataset||typeof dataset!=="object")return {valid:false,errors:["dataset must be an object"],warnings:[],recordCount:0,provenance:null};
  if(dataset.species!=="Felis catus")errors.push("species must be Felis catus");
  for(const key of REQUIRED_META)if(typeof dataset[key]!=="string"||!dataset[key].trim())errors.push("metadata."+key+" is required");
  if(typeof dataset.sourceUrl==="string"&&!/^https?:\/\//i.test(dataset.sourceUrl))errors.push("sourceUrl must be an http(s) URL");
  if(!Array.isArray(dataset.records)||dataset.records.length===0)errors.push("records must contain at least one annotated observation");
  const ids=new Set();
  for(const [i,row] of (Array.isArray(dataset.records)?dataset.records:[]).entries()){
    const p="records["+i+"]";
    if(!row||typeof row!=="object"){errors.push(p+" must be an object");continue;}
    if(typeof row.id!=="string"||!row.id.trim())errors.push(p+".id is required");
    else if(ids.has(row.id))errors.push(p+".id must be unique");else ids.add(row.id);
    if(!ACTIONS.includes(row.observedAction))errors.push(p+".observedAction must be one of "+ACTIONS.join(", "));
    validateInputGroup(row.state,INPUT_FIELDS.state,p+".state",errors);
    validateInputGroup(row.near,INPUT_FIELDS.near,p+".near",errors);
    validateInputGroup(row.stimuli,INPUT_FIELDS.stimuli,p+".stimuli",errors);
    for(const [group,schema] of Object.entries(INPUT_FIELDS)){
      const values=row[group]&&typeof row[group]==="object"&&!Array.isArray(row[group])?row[group]:{};
      for(const key of Object.keys(schema))if(values[key]===undefined)warnings.push(p+"."+group+"."+key+" is missing; the model may use a default or fallback");
    }
    if(row.durationSeconds!==undefined&&(!finite(row.durationSeconds)||row.durationSeconds<=0))errors.push(p+".durationSeconds must be positive");
  }
  return {valid:errors.length===0,errors,warnings,recordCount:Array.isArray(dataset.records)?dataset.records.length:0,provenance:{species:dataset.species,sourceTitle:dataset.sourceTitle||null,sourceUrl:dataset.sourceUrl||null,license:dataset.license||null,observationMethod:dataset.observationMethod||null,observer:dataset.observer||null}};
}
export function evaluateCatObservationDataset(BrainClass,dataset){
  if(typeof BrainClass!=="function")throw new TypeError("BrainClass must be a constructor");
  const validation=validateCatObservationDataset(dataset);
  if(!validation.valid)return {valid:false,validation,metrics:null,results:[],scope:"No evaluation was run because the observation dataset failed validation."};
  const confusion=Object.fromEntries(ACTIONS.map(actual=>[actual,Object.fromEntries([...ACTIONS,"__invalid__"].map(predicted=>[predicted,0]))]));
  const invalidPredictions=[];
  const results=dataset.records.map(row=>{
    const brain=new BrainClass();
    const rawPrediction=brain.step(1/30,{...row.state},{...row.near},{...row.stimuli});
    const predictionValid=ACTIONS.includes(rawPrediction);
    const predictedAction=predictionValid?rawPrediction:(typeof rawPrediction==="string"?rawPrediction:rawPrediction===null?"null":typeof rawPrediction);
    if(predictionValid)confusion[row.observedAction][predictedAction]++;
    else {confusion[row.observedAction].__invalid__++;invalidPredictions.push({id:row.id,predictedAction});}
    return {id:row.id,observedAction:row.observedAction,predictedAction, predictionValid,correct:predictionValid&&predictedAction===row.observedAction};
  });
  const total=results.length,correct=results.filter(x=>x.correct).length;
  const perClass=ACTIONS.map(action=>{
    const tp=confusion[action][action];
    const support=[...ACTIONS,"__invalid__"].reduce((sum,pred)=>sum+confusion[action][pred],0);
    const predicted=ACTIONS.reduce((sum,actual)=>sum+confusion[actual][action],0);
    const precision=predicted?tp/predicted:0,recall=support?tp/support:0;
    return {action,support,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};
  });
  const observedCounts=ACTIONS.map(a=>ACTIONS.reduce((s,p)=>s+confusion[a][p],0));
  const predictedCounts=ACTIONS.map(a=>ACTIONS.reduce((s,p)=>s+confusion[p][a],0));
  const expectedAgreement=observedCounts.reduce((s,n,i)=>s+n*predictedCounts[i],0)/(total*total);
  const observedAgreement=correct/total;
  const kappa=1-expectedAgreement===0?0:(observedAgreement-expectedAgreement)/(1-expectedAgreement);
  return {valid:true,validation,metrics:{n:total,accuracy:correct/total,invalidPredictionCount:invalidPredictions.length,balancedAccuracy:perClass.filter(x=>x.support>0).reduce((s,x)=>s+x.recall,0)/perClass.filter(x=>x.support>0).length,balancedAccuracyClassCount:perClass.filter(x=>x.support>0).length,unsupportedClasses:perClass.filter(x=>x.support===0).map(x=>x.action),macroF1:perClass.reduce((s,x)=>s+x.f1,0)/ACTIONS.length,cohenKappa:kappa,perClass,confusionMatrix:confusion},results,invalidPredictions,scope:"Agreement with the supplied annotated sample only. Not population-level accuracy, clinical validation, or proof of biological equivalence."};
}
export const CAT_OBSERVATION_DATASET_SCHEMA=Object.freeze({
  schemaVersion:"1.0",species:"Felis catus",actions:ACTIONS,
  metadata:REQUIRED_META,
  recordFields:["id","observedAction","state","near","stimuli","durationSeconds"],
  ranges:{hunger_energy_curiosity_stress:"0..100",near_and_stimuli:"0..1"},
  note:"Only independently annotated real observations belong in a research dataset. Keep source, license, observer and annotation protocol."
});

const CRCD_ACTION_MAP=Object.freeze({
  "Eating":"eat",
  "Object play":"play",
  "Locomotor play":"play",
  "Resting (lying down/loaf)":"rest",
  "Resting (sitting)":"rest",
  "Exploring the area or objects":"explore"
});

/**
 * CRCD filenames encode camera and recording-session start time before "_clip_".
 * This identifies a camera recording, not a cross-camera real-world event.
 */
export function getCrCdRecordingSessionId(videoFilename){
  if(typeof videoFilename!=="string")return null;
  const match=videoFilename.match(/^([^_]+)_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})_clip_/);
  return match?match[1]+"_"+match[2]:null;
}

export function adaptCrCdActionAnnotation(annotation,featuresByClip={}){
  if(!annotation||typeof annotation!=="object"||typeof annotation.video_filename!=="string"||!annotation.objects||typeof annotation.objects!=="object")
    throw new TypeError("CRCD action annotation must contain video_filename and objects");
  const sessionId=getCrCdRecordingSessionId(annotation.video_filename);
  if(!sessionId)throw new TypeError("CRCD video_filename does not match the documented camera/session/clip filename pattern");
  const records=[],excluded=[];
  for(const [objectId,item] of Object.entries(annotation.objects)){
    const mapped=CRCD_ACTION_MAP[item?.action];
    if(!mapped){excluded.push({objectId,action:item?.action||"unknown",reason:"No defensible mapping to the four DIGI-CAT action classes"});continue;}
    if(typeof item?.cat_identity!=="string"||!item.cat_identity.trim()){
      excluded.push({objectId,action:item.action,reason:"CRCD cat_identity is missing; stable cat-level grouping is not possible"});
      continue;
    }
    const features=featuresByClip[annotation.video_filename+"#"+objectId];
    if(!features){excluded.push({objectId,action:item.action,reason:"Observed label exists, but model input features were not supplied"});continue;}
    records.push({
      id:annotation.video_filename+"#"+objectId,
      observedAction:mapped,
      sourceAction:item.action,
      videoFilename:annotation.video_filename,
      catIdentity:item.cat_identity,
      sessionId,
      actionStartFrame:item.action_start_frame??null,
      actionEndFrame:item.action_end_frame??null,
      state:{...features.state},
      near:{...features.near},
      stimuli:{...features.stimuli}
    });
  }
  return {records,excluded,source:"Cat Royale Comprehensive Dataset (CRCD), CRCD-act",license:"CC BY-NC-ND 4.0",note:"This adapter maps a limited subset of expert labels. sessionId identifies the camera recording named in the clip filename, not a cross-camera event. CRCD splits are clip-level and may divide consecutive clips from one recording across splits. The adapter does not extract state/sensory features from video; those must be independently measured or annotated."};
}

/**
 * Verify that a precomputed train/test split is independent at both cat and
 * recording-session level. This checks a split; it does not create one.
 */
export function validateCatObservationSplit(trainRecords,testRecords){
  const errors=[];
  if(!Array.isArray(trainRecords)||trainRecords.length===0)errors.push("trainRecords must be a non-empty array");
  if(!Array.isArray(testRecords)||testRecords.length===0)errors.push("testRecords must be a non-empty array");
  if(errors.length)return {valid:false,errors,trainCount:Array.isArray(trainRecords)?trainRecords.length:0,testCount:Array.isArray(testRecords)?testRecords.length:0,scope:"Split validation only; no model evaluation was run."};
  const collect=(records,split)=>{
    const cats=new Set(),sessions=new Set(),ids=new Set();
    records.forEach((row,index)=>{
      if(!row||typeof row!=="object"||Array.isArray(row)){errors.push(split+"["+index+"] must be an object");return;}
      if(typeof row.id!=="string"||!row.id.trim())errors.push(split+"["+index+"].id is required");
      else if(ids.has(row.id))errors.push(split+" contains duplicate record id "+row.id);
      else ids.add(row.id);
      if(typeof row.catIdentity!=="string"||!row.catIdentity.trim())errors.push(split+"["+index+"].catIdentity is required");
      else cats.add(row.catIdentity);
      if(typeof row.sessionId!=="string"||!row.sessionId.trim())errors.push(split+"["+index+"].sessionId is required");
      else sessions.add(row.sessionId);
    });
    return {cats,sessions,ids};
  };
  const train=collect(trainRecords,"trainRecords"),test=collect(testRecords,"testRecords");
  const overlap=(left,right)=>[...left].filter(value=>right.has(value)).sort();
  const catOverlap=overlap(train.cats,test.cats),sessionOverlap=overlap(train.sessions,test.sessions),idOverlap=overlap(train.ids,test.ids);
  if(catOverlap.length)errors.push("cat identities appear in both splits: "+catOverlap.join(", "));
  if(sessionOverlap.length)errors.push("recording sessions appear in both splits: "+sessionOverlap.join(", "));
  if(idOverlap.length)errors.push("record IDs appear in both splits: "+idOverlap.join(", "));
  const valid=errors.length===0;
  return {
    valid,errors,trainCount:trainRecords.length,testCount:testRecords.length,
    trainCatCount:train.cats.size,testCatCount:test.cats.size,
    trainSessionCount:train.sessions.size,testSessionCount:test.sessions.size,
    scope:valid?"No cat identity or recording session is shared across these supplied splits. This does not establish population representativeness.":"Split independence could not be established; do not report held-out test performance."
  };
}
