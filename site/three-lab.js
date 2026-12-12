import * as THREE from "three";
import { DigicatBodyControlAPI } from "./digicat-body-control.js";
import { DigicatExpressionEngine } from "./digicat-expression-engine.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CognitiveCatBrain, REGION_LABELS } from "../brain/original/cognitive-brain.js";
import { mergeSceneSensoryInputs } from "./scene-sensory-inputs.js";

const $=id=>document.getElementById(id), clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const body=document.body;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9cb7c0); scene.fog=new THREE.Fog(0x9cb7c0,24,48);
const camera=new THREE.PerspectiveCamera(58,1,.1,120); camera.position.set(12,10,14);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
$("viewport").appendChild(renderer.domElement);
const fullscreenBtn=$("fullscreenBtn");
fullscreenBtn?.addEventListener("click",async()=>{try{if(!document.fullscreenElement){await $("viewport").requestFullscreen();}else{await document.exitFullscreen();}}catch(error){console.warn("Tam ekran açılamadı:",error);}});
document.addEventListener("fullscreenchange",()=>{if(fullscreenBtn)fullscreenBtn.textContent=document.fullscreenElement?"⤢ Tam ekrandan çık":"⛶ Tam ekran";requestAnimationFrame(resize);});
const orbit=new OrbitControls(camera,renderer.domElement); orbit.target.set(0,0,0); orbit.enableDamping=true; orbit.dampingFactor=.07; orbit.maxPolarAngle=Math.PI*.48; orbit.minDistance=2.4; orbit.maxDistance=34; orbit.enableZoom=false;
renderer.domElement.addEventListener("wheel",e=>{if(cameraMode!=="free")return;e.preventDefault();const offset=camera.position.clone().sub(orbit.target);const distance=THREE.MathUtils.clamp(offset.length()*Math.exp(e.deltaY*.001),2.4,34);offset.setLength(distance);camera.position.copy(orbit.target).add(offset);orbit.update();},{passive:false});
const hemi=new THREE.HemisphereLight(0xe3f2ff,0x74614a,2.1); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffedcf,3.0); sun.position.set(-6,13,7); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);
const fill=new THREE.DirectionalLight(0x9abaff,.8); fill.position.set(8,6,-8);scene.add(fill);
const loader=new GLTFLoader();
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={wall:mat(0xd9d1bf),floor:mat(0x9b7960),wood:mat(0x8a634a),lightWood:mat(0xc4a27f),fabric:mat(0x687f85),cream:mat(0xe4d5bb),linen:mat(0x9bb5ae),plant:mat(0x578b6a),dark:mat(0x354d4d),metal:mat(0x778b8b,.4,.5),toy:mat(0x897bd2),food:mat(0xd9a85f)};
function box(parent,name,pos,size,material,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(...size),material);o.name=name;o.position.set(...pos);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;}
function sphere(parent,name,pos,scale,material){const o=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),material);o.name=name;o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;parent.add(o);return o;}
function group(parent,name,pos=[0,0,0]){const g=new THREE.Group();g.name=name;g.position.set(...pos);parent.add(g);return g;}
const house=group(scene,"DIGI-CAT House");
box(house,"floor",[0,-.12,0],[18,.24,14],M.floor,false);
for(let x=-8.7;x<=8.7;x+=.9) box(house,"floor plank seam",[x,.006,0],[.018,.01,13.8],mat(0x725b49),false);
box(house,"back wall",[0,1.8,-7],[18,3.6,.22],M.wall,false);
box(house,"left wall",[-9,1.8,0],[.22,3.6,14],M.wall,false);
box(house,"right wall",[9,1.8,0],[.22,3.6,14],M.wall,false);
box(house,"front wall left",[-6.1,1.8,7],[5.8,3.6,.22],M.wall,false);
box(house,"front wall right",[6.1,1.8,7],[5.8,3.6,.22],M.wall,false);
box(house,"living kitchen divider",[-1.7,1.4,-3],[.16,2.8,7.8],M.wall,false);
box(house,"bedroom divider",[2.8,1.35,3.8],[.16,2.7,6.2],M.wall,false);
function rug(x,z,w,d,color){const o=new THREE.Mesh(new THREE.BoxGeometry(w,.04,d),mat(color));o.position.set(x,.03,z);o.receiveShadow=true;house.add(o);}
rug(-5,1,5.1,4.1,0x849d9a);rug(5,4.4,5,4,0x9b8caf);rug(4,-4.6,5.3,3.3,0xb7ae94);
// Living room
const sofa=group(house,"Sofa",[-5,.0,-1.1]);
box(sofa,"sofa base",[0,.45,0],[3.3,.8,1.35],M.fabric);
box(sofa,"sofa back",[0,1.05,-.55],[3.3,1.05,.32],M.fabric);
for(const x of [-1.45,1.45])box(sofa,"sofa arm",[x,.78,0],[.38,.9,1.4],M.fabric);
for(const x of [-.9,0,.9]){const c=box(sofa,"cushion",[x,.91,-.25],[.78,.18,.66],M.cream);c.rotation.y=.08;}
box(house,"coffee table",[-4.8,.43,2.0],[2.4,.12,1.3],M.lightWood);for(const x of [-5.75,-3.85])for(const z of [1.55,2.45])box(house,"table leg",[x,.2,z],[.1,.42,.1],M.wood);
box(house,"bookshelf",[-8,.95,-4.9],[.48,1.9,2.6],M.wood);
for(let y=.35;y<1.8;y+=.48)box(house,"bookshelf shelf",[-7.72,y,-4.9],[.1,.07,2.45],M.lightWood);
// Kitchen
box(house,"kitchen counter",[4.7,.55,-5.4],[6.4,1.1,.8],M.cream);
box(house,"countertop",[4.7,1.14,-5.4],[6.48,.09,.88],M.lightWood);
for(let x=2.1;x<=7.3;x+=1.3)box(house,"cabinet door",[x,.52,-4.96],[1.18,.8,.06],M.wood);
box(house,"fridge",[7.9,1.3,-3.3],[1.2,2.6,1.3],M.metal);
const bowl=group(house,"Food bowl",[6.7,.07,-2.7]);const bowlMesh=new THREE.Mesh(new THREE.CylinderGeometry(.38,.48,.18,32,1,true),M.metal);bowlMesh.position.y=.13;bowl.add(bowlMesh);const kibble=sphere(bowl,"food",[0,.16,0],[.28,.05,.28],M.food);
// Ev detaylari: pencere dogramalari, cam, mutfak evyesi ve ocak.
const windowGlass=new THREE.MeshPhysicalMaterial({color:0x9bd5e8,transparent:true,opacity:.28,roughness:.12,metalness:.08});
function addWindow(x,y,z,w,h,rotation=0){const frame=group(house,"Window frame",[x,y,z]);frame.rotation.y=rotation;box(frame,"window glass",[0,0,0],[w,h,.045],windowGlass,false);for(const xx of [-w/2,w/2])box(frame,"window vertical trim",[xx,0,.045],[.09,h+.12,.12],M.cream);for(const yy of [-h/2,h/2])box(frame,"window horizontal trim",[0,yy,.045],[w+.12,.09,.12],M.cream);box(frame,"window crossbar",[0,0,.08],[.045,h,.06],M.cream,false);}
addWindow(-3.8,2.15,-6.82,2.5,1.35);addWindow(8.82,2.15,.1,2.4,1.35,Math.PI/2);
// Sink and faucet on the kitchen counter
box(house,"kitchen sink basin",[3.25,1.205,-5.38],[1.05,.045,.48],M.metal,false);
box(house,"sink inner",[3.25,1.23,-5.38],[.78,.025,.32],mat(0x344e57,.25,.25),false);
const tap= new THREE.Mesh(new THREE.TorusGeometry(.18,.035,8,20,Math.PI),M.metal);tap.position.set(3.25,1.48,-5.72);tap.rotation.z=Math.PI;house.add(tap);
box(house,"stove top",[5.65,1.22,-5.38],[1.15,.07,.7],mat(0x303b40,.28,.35));
for(const x of [5.32,5.92])for(const z of [-5.58,-5.18]){const burner=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.035,24),M.dark);burner.position.set(x,1.27,z);house.add(burner);}
for(const x of [2.2,3.5,4.8,6.1,7.4]){const handle=box(house,"cabinet handle",[x,.55,-4.91],[.34,.045,.045],M.metal);}
// Baseboards and ceiling trim make room edges read more like a finished interior.
for(const z of [-6.84,6.84])box(house,"baseboard",[0,.13,z],[17.7,.22,.08],M.cream,false);
for(const x of [-8.84,8.84])box(house,"baseboard",[x,.13,0],[.08,.22,13.7],M.cream,false);
// Bedroom
const bed=group(house,"Cat bed",[5.1,.0,4.9]);box(bed,"bed base",[0,.22,0],[3.5,.45,2.5],M.wood);box(bed,"mattress",[0,.53,0],[3.35,.24,2.35],M.linen);box(bed,"pillow",[0,.72,-.83],[1.1,.18,.62],M.cream);
for(const x of [-1.4,1.4])box(bed,"bed leg",[x,.11,0],[.15,.22,.15],M.wood);
box(house,"night stand",[7.6,.4,3.9],[.9,.8,.8],M.lightWood);sphere(house,"lamp shade",[7.6,1.08,3.9],[.27,.28,.27],mat(0xffe2a1));
const toy=group(house,"Toy mouse",[-3,.15,4]);sphere(toy,"toy body",[0,0,0],[.27,.17,.18],M.toy);sphere(toy,"toy ear",[-.12,.14,-.09],[.1,.1,.1],M.cream);const tailToy=box(toy,"toy tail",[.3,.02,0],[.42,.035,.035],M.cream);tailToy.rotation.z=.35;
// plants, windows and room labels
function plant(x,z){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.2,.27,.38,16),mat(0x9e7862));pot.position.set(x,.19,z);house.add(pot);const stem=box(house,"plant stem",[x,.72,z],[.04,.78,.04],M.plant,false);for(let i=0;i<5;i++)sphere(house,"leaf",[x+Math.sin(i*1.4)*.28,.83+i%2*.16,z+Math.cos(i*1.4)*.22],[.2,.1,.09],M.plant);}
plant(-7.6,4.8);plant(7.9,-6);plant(-.7,-5.6);
const roomLabelMeshes=[];
function label(text,x,z,color="#f6f5ed"){const c=document.createElement("canvas");c.width=512;c.height=128;const cx=c.getContext("2d");cx.fillStyle="#122334bb";cx.roundRect(4,4,504,120,20);cx.fill();cx.font="bold 44px Arial";cx.fillStyle=color;cx.textAlign="center";cx.textBaseline="middle";cx.fillText(text,256,65);const t=new THREE.CanvasTexture(c);const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide});const p=new THREE.Mesh(new THREE.PlaneGeometry(2.7,.67),m);p.position.set(x,2.8,z);house.add(p);roomLabelMeshes.push(p);}
label("SALON",-5,-6.78);label("MUTFAK",4.8,-6.78);label("YATAK ODASI",5.4,2.5);
// Room edge lights
const area=new THREE.PointLight(0xffe4bb,14,12);area.position.set(-5,3,1);house.add(area);
const kitchenLight=new THREE.PointLight(0xd3f0ff,12,10);kitchenLight.position.set(5,3,-4);house.add(kitchenLight);
const bedLight=new THREE.PointLight(0xe5d2ff,9,9);bedLight.position.set(5,2.6,5);house.add(bedLight);

// Cat primitive fallback: a 3D stand-in, replaced by the uploaded mesh when export arrives.
const catRoot=group(scene,"DIGI-CAT");const catBody=group(catRoot,"Cat body");catBody.scale.setScalar(.78);
sphere(catBody,"torso",[0,.42,0],[.54,.4,.82],mat(0xcbb69a));
sphere(catBody,"chest",[0,.42,-.48],[.37,.34,.33],mat(0xe3d0b2));
sphere(catBody,"head",[0,.95,-.67],[.4,.38,.38],mat(0xd6c19f));
const earMat=mat(0xc7a0a0),earPivots=[];
for(const x of [-.26,.26]){
 const pivot=group(catBody,"catEar",[x,1.18,-.72]);const e=new THREE.Mesh(new THREE.ConeGeometry(.17,.37,4),mat(0xd4bd9d));e.position.y=.06;e.rotation.z=x<0?.25:-.25;pivot.add(e);sphere(pivot,"inner ear",[0,.04,.13],[.075,.12,.04],earMat);earPivots.push({pivot,side:x<0?-1:1});
}
for(const x of [-.15,.15])sphere(catBody,"eye",[x,1.02,-.992],[.045,.066,.025],mat(0x263d39,.3));
sphere(catBody,"nose",[0,.88,-1.045],[.055,.04,.03],mat(0x9d6d73));
// Dört ayrı bacak ve eklem: fallback kedi artık yalnızca gövde sallamıyor.
const catLegs=[];
for(const x of [-.3,.3])for(const z of [-.43,.48]){
 const leg=group(catBody,"catLeg",[x,.34,z]);
 const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.28,4,8),mat(0xcbb69a));upper.position.y=-.12;leg.add(upper);
 const paw=sphere(leg,"cat paw",[0,-.29,-.035],[.13,.09,.17],mat(0xe3d0b2));
 catLegs.push({pivot:leg,x,z});
}
const catHead=catBody.getObjectByName("head");
const catEyes=catBody.children.filter(o=>o.name==="eye");
const whiskerMaterial=new THREE.LineBasicMaterial({color:0x6e6255,transparent:true,opacity:.72});
const whiskerPoints=[];
for(const side of [-1,1])for(let i=0;i<3;i++){const y=.88+(i-1)*.055;whiskerPoints.push(side*.22,y,-1.02,side*.78,y+(i-1)*.12,-1.08);}
const whiskerGeometry=new THREE.BufferGeometry();whiskerGeometry.setAttribute("position",new THREE.Float32BufferAttribute(whiskerPoints,3));const whiskers=new THREE.LineSegments(whiskerGeometry,whiskerMaterial);catBody.add(whiskers);
const tailPivot=group(catBody,"tailPivot",[-.08,.55,.66]);const tailMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.75,4,8),mat(0xc5a986));tailMesh.position.set(0,.23,.38);tailMesh.rotation.x=-.7;tailPivot.add(tailMesh);
let catModelKind="procedural 3D fallback", catMixer=null, catActions={}, activeAction=null, walkClock=0, importedCat=null, importedBaseY=0,catRig=null,ownerRig=null,catBodyController=null,catExpressionEngine=null;
const catUrl=body.dataset.catSrc;
function fitModel(root,targetSize){const b=new THREE.Box3().setFromObject(root);const size=b.getSize(new THREE.Vector3());const center=b.getCenter(new THREE.Vector3());const max=Math.max(size.x,size.y,size.z)||1;const scale=targetSize/max;root.scale.setScalar(scale);root.position.sub(center.multiplyScalar(scale));root.position.y+=(size.y*scale)/2;return new THREE.Box3().setFromObject(root);}
function setModelMaterial(root){root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(!o.material){o.material=mat(0xd3c7b8);}}});}
function collectRig(root){
 const rig={bones:[],head:null,arms:[],legs:[],ears:[],tails:[]};
 root.traverse(o=>{if(!o.isBone)return;const n=o.name.toLowerCase();rig.bones.push({bone:o,name:n,base:o.rotation.clone()});if(/head|neck/.test(n))rig.head=rig.head||o;if(/arm|shoulder|upperarm|forearm|elbow|hand/.test(n))rig.arms.push({bone:o,name:n,base:o.rotation.clone()});if(/leg|thigh|hip|knee|calf|foot|ankle/.test(n))rig.legs.push({bone:o,name:n,base:o.rotation.clone()});if(/ear/.test(n))rig.ears.push({bone:o,name:n,base:o.rotation.clone()});if(/tail/.test(n))rig.tails.push({bone:o,name:n,base:o.rotation.clone()});});
 return rig;
}
function animateRig(rig,t,walking,playful=false,instincts=null){
 if(!rig)return;
 if(rig.head){const base=rig.bones.find(b=>b.bone===rig.head)?.base||new THREE.Euler();const hunt=instincts?.hunting?.target||0,sound=instincts?.sound?.orienting||0,groom=instincts?.grooming?.activity||0;rig.head.rotation.x=base.x+Math.sin(t*1.25)*.035+hunt*.12+groom*.18;rig.head.rotation.y=base.y+Math.sin(t*.7)*.045+(instincts?.sound?.direction==="left"?-.22:instincts?.sound?.direction==="right"?.22:0)*sound;}
 rig.arms.forEach((b,i)=>{const side=/left|_l|\.l/.test(b.name)?-1:1;const swing=walking?Math.sin(t*7+i*Math.PI)*.42:Math.sin(t*1.8+i)*.035;b.bone.rotation.x=b.base.x+swing;if(/shoulder|upperarm|arm/.test(b.name))b.bone.rotation.z=b.base.z+(playful?Math.sin(t*5+i)*.12:side*.025);});
 rig.legs.forEach((b,i)=>{const swing=walking?Math.sin(t*7+i*Math.PI)*.48:playful?Math.sin(t*6+i)*.08:0;b.bone.rotation.x=b.base.x+swing;});
  rig.ears.forEach((b,i)=>{const side=/left|_l|\.l/.test(b.name)?-1:1;const alert=instincts?.sound?.orienting||0,threat=instincts?.threatPain?.avoidance||0;b.bone.rotation.z=b.base.z+side*(alert*.24+threat*.12)+Math.sin(t*2+i)*.015;});
  rig.tails.forEach((b,i)=>{const fear=instincts?.threatPain?.avoidance||0,play=instincts?.hunting?.chase||0;b.bone.rotation.x=b.base.x+Math.sin(t*(play>0.4?5:2.2)+i)*(.08+play*.18);b.bone.rotation.z=b.base.z+fear*.2;});
}
function colorOwnerModel(root,key){
 // Grab3D/PLY kaynağı tek mesh ve materyalsiz: mesh'i Yüksekliğe göre vertex-color katmanlarına boya.
 // Böylece tek materyali tek renge boyamak yerine ayakkabı, pantolon, üst, ten ve saç ayrılır.
 const palette=key==="b"
  ? {shoes:0x292f39,pants:0x51436f,shirt:0xc56b91,skin:0xd7a47f,hair:0x38251f}
  : {shoes:0x292f39,pants:0x344b68,shirt:0x3988c9,skin:0xd7a47f,hair:0x493329};
 root.traverse(o=>{
  if(!o.isMesh||!o.geometry)return;
  o.geometry=o.geometry.clone();
  const geometry=o.geometry,position=geometry.attributes.position;
  if(!position)return;
  let minY=Infinity,maxY=-Infinity;
  for(let i=0;i<position.count;i++){const y=position.getY(i);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  const height=Math.max(.0001,maxY-minY),colors=new Float32Array(position.count*3),c=new THREE.Color();
  for(let i=0;i<position.count;i++){
   const t=(position.getY(i)-minY)/height;
   // Modelin dikey ekseninde bölgesel renkler; tek parça PLY için yaklaşık görsel renklendirme.
   const hex=t<.095?palette.shoes:t<.39?palette.pants:t<.69?palette.shirt:t<.86?palette.skin:palette.hair;
   c.setHex(hex);colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;
  }
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const materials=Array.isArray(o.material)?o.material:[o.material];
  o.material=materials.map(m=>{
   const clone=m?m.clone():new THREE.MeshStandardMaterial();
   clone.color.setHex(0xffffff);clone.vertexColors=true;clone.needsUpdate=true;return clone;
  });
  o.castShadow=true;o.receiveShadow=true;
 });
}
function setAssetStatus(text,done){const li=[...$("assetList").querySelectorAll("li")];if(li[0]){li[0].innerHTML='<i class="'+(done?"done":"pending")+'"></i>'+text;}}
// Show the procedural cat and the 3D room immediately; the large GLB swaps in when ready.
$("loading").style.display="none";
$("modelChip").textContent="3D sahne hazır · ayrıntılı kedi modeli yükleniyor";
setAssetStatus("Kedi modeli indiriliyor…",false);
loader.load(catUrl,(gltf)=>{
  const imported=gltf.scene;setModelMaterial(imported);fitModel(imported,2.25);importedCat=imported;importedBaseY=imported.position.y;catRig=collectRig(imported);
  catBodyController=new DigicatBodyControlAPI({root:imported,actions:catActions,mode:"basic"});
  catExpressionEngine=new DigicatExpressionEngine({root:imported});
  catBodyController.activeBasicAction=activeAction;
  window.DIGICATBodyControl=Object.freeze({setMode:mode=>catBodyController.setMode(mode),setJointTarget:(name,target)=>catBodyController.setJointTarget(name,target),setGroupTarget:(group,target)=>catBodyController.setGroupTarget(group,target),getState:()=>catBodyController.getState(),getRigReport:()=>catBodyController.getRigReport(),getExpressionReport:()=>catExpressionEngine.getReport(),setExpression:(channel,intensity)=>catExpressionEngine.setExpression(channel,intensity),clearExpressions:()=>catExpressionEngine.clearExpressions()});
  catBody.visible=false;catRoot.add(imported);catModelKind="cat.glb";
  if(gltf.animations&&gltf.animations.length){catMixer=new THREE.AnimationMixer(imported);gltf.animations.forEach(a=>catActions[a.name.toLowerCase()]=catMixer.clipAction(a));const idle=Object.keys(catActions).find(k=>k.includes("idle")||k.includes("stand"));if(idle){activeAction=catActions[idle];activeAction.play();}}
  if(catBodyController)catBodyController.activeBasicAction=activeAction;
  $("modelChip").textContent="Kedi: ayrıntılı cat.glb yüklendi";setAssetStatus("Kedi modeli: cat.glb yüklendi",true);
  if(gltf.animations?.length){$("assetList").children[2].innerHTML='<i class="done"></i>'+gltf.animations.length+' animasyon klibi bulundu';}
  else {$("assetList").children[2].innerHTML='<i class="pending"></i>Hazır animasyon bulunamadı · rig kontrolü gerekli';}
},(event)=>{
  if(event.lengthComputable){const pct=Math.round(event.loaded/event.total*100);$("modelChip").textContent="Ayrıntılı kedi modeli yükleniyor · "+pct+"%";setAssetStatus("Kedi modeli indiriliyor · "+pct+"%",false);}
},(e)=>{
  console.error("DIGI-CAT cat.glb load failed:",e);
  $("modelChip").textContent="Geçici 3D kedi aktif · cat.glb yüklenemedi";
  setAssetStatus("cat.glb yüklenemedi · geçici 3D kedi gösteriliyor",false);
  $("loading").style.display="none";
});
catRoot.position.set(-2.4,0,.8);

// A selectable extra GLB can be assigned to the owner viewpoint.
let ownerRoot=null,ownerMixer=null,ownerActions={},ownerUrl="",ownerLoadToken=0;
const ownerAnchor=new THREE.Vector3(-.65,0,1.25);
function makeFallbackOwner(key){
 const root=new THREE.Group(),female=key==="b";
 const skin=mat(0xd7a47f),shirt=mat(female?0xc56b91:0x3988c9),pants=mat(female?0x4d426f:0x344b68),hair=mat(female?0x38251f:0x493329),shoe=mat(0x292f39);
 const torso=box(root,"owner torso",[0,1.05,0],[.58,.78,.32],shirt);
 sphere(root,"owner head",[0,1.72,0],[.25,.31,.24],skin);
 sphere(root,"owner hair",[0,1.91,-.025],[.27,.19,.25],hair);
 for(const x of [-.16,.16]){const leg=box(root,"owner leg",[x,.43,0],[.2,.68,.23],pants);box(root,"owner shoe",[x,.09,-.06],[.23,.15,.34],shoe);}
 const arms=[];
 for(const x of [-.39,.39]){const arm=group(root,"owner arm",[x,1.32,0]);const upper=box(arm,"owner upper arm",[0,-.2,0],[.17,.48,.18],shirt);sphere(arm,"owner hand",[0,-.48,-.01],[.1,.11,.1],skin);arms.push(arm);}
 root.userData.fallbackArms=arms;
 return root;
}
function removeOwner(){ownerLoadToken++;if(ownerRoot){scene.remove(ownerRoot);ownerRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});ownerRoot=null;}ownerMixer=null;ownerActions={};ownerRig=null;}
function loadOwner(key){
 removeOwner();ownerUrl=key;
 if(!key){$("assetList").children[1].innerHTML='<i class="pending"></i>Karakter seçilmedi';return;}
 const requestToken=ownerLoadToken;
 const thisOwner=new THREE.Group();thisOwner.name="Owner model anchor";thisOwner.position.copy(ownerAnchor);thisOwner.rotation.y=Math.PI/2;const fallbackOwner=makeFallbackOwner(key);thisOwner.add(fallbackOwner);scene.add(thisOwner);ownerRoot=thisOwner;
 $("assetList").children[1].innerHTML='<i class="pending"></i>'+(key==="a"?"Erkek":"Kadın")+' karakter hazırlanıyor…';
 const src=key==="a"?body.dataset.ownerA:body.dataset.ownerB;
 loader.load(src,g=>{
   if(requestToken!==ownerLoadToken||ownerRoot!==thisOwner)return;
   // Kullanıcının gönderdiği white_mesh GLB modelini ana sahip karakteri olarak kullan.
   const model=g.scene;setModelMaterial(model);
   // Modeli dünya koordinatlarına göre değil, kendi yerel sınır kutusuna göre normalize et.
   model.updateMatrixWorld(true);
   const rawBounds=new THREE.Box3().setFromObject(model);
   const rawSize=rawBounds.getSize(new THREE.Vector3());
   const rawCenter=rawBounds.getCenter(new THREE.Vector3());
   const rawMax=Math.max(rawSize.x,rawSize.y,rawSize.z);
   const meshCount=[];model.traverse(o=>{if(o.isMesh&&o.geometry)meshCount.push(o);});
   if(!meshCount.length||!Number.isFinite(rawMax)||rawMax<0.001){
    console.error("Owner GLB boş veya geçersiz sınır kutusu",rawSize);
    $("assetList").children[1].innerHTML='<i class="pending"></i>Yüklenen model boş/geçersiz · yedek karakter gösteriliyor';
    return;
   }
   const ownerScale=2.25/rawMax;
   model.scale.setScalar(ownerScale);
   model.position.sub(rawCenter.multiplyScalar(ownerScale));
   model.position.y+=rawSize.y*ownerScale/2;
   model.updateMatrixWorld(true);
   colorOwnerModel(model,key);
   model.name="Imported owner model";model.visible=true;thisOwner.add(model);fallbackOwner.visible=false;ownerRig=collectRig(model);
   $("assetList").children[1].innerHTML='<i class="done"></i>'+(key==="a"?"Erkek":"Kadın")+' · yüklenen 3D model aktif ('+meshCount.length+' parça)';
 },undefined,(error)=>{if(requestToken!==ownerLoadToken)return;console.error("DIGI-CAT owner GLB load failed:",error);fallbackOwner.visible=true;$("assetList").children[1].innerHTML='<i class="pending"></i>'+(key==="a"?"Erkek":"Kadın")+' model yüklenemedi · yedek karakter gösteriliyor';});
}
$("ownerModel").addEventListener("change",e=>loadOwner(e.target.value));
// Sahip ilk açılışta da sahnede hazır bulunsun.
$("ownerModel").value="a";loadOwner("a");

// Camera modes
let cameraMode="free", yaw=0, pitch=-.08, dragging=false, lastX=0,lastY=0;
function cameraName(m){return ({free:"Serbest kamera",cat:"Kedinin gözünden",owner:"Sahibinin gözünden"})[m];}
function setCamera(m){
 cameraMode=m;roomLabelMeshes.forEach(label=>label.visible=m==="free");document.querySelectorAll(".cam").forEach(b=>b.classList.toggle("active",b.dataset.camera===m));
 $("cameraTitle").textContent=cameraName(m);
 orbit.enabled=m==="free";
 $("viewHint").textContent=m==="free"?"Sürükle: kamerayı döndür · Tekerlek: yakınlaş/uzaklaş":"Sürükle: baş/kamera yönünü çevir · WASD: hareket";
}
document.querySelectorAll(".cam").forEach(b=>b.addEventListener("click",()=>setCamera(b.dataset.camera)));
renderer.domElement.addEventListener("pointerdown",e=>{if(cameraMode!=="free"){dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);}});
renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.005;pitch=clamp(pitch-dy*.003,-.65,.55);});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointercancel",()=>dragging=false);

// Simulation state + simplified LIF populations
let state={hunger:48,energy:76,curiosity:62,stress:18},mode="auto",paused=false,action="EXPLORE",targetPos=null,sim=0,last=performance.now(),autoDecisionClock=0;
const keys=new Set(),groups=["eat","play","rest","explore"],nCells=24;
const neurons=Object.fromEntries(groups.map(k=>[k,Array.from({length:nCells},(_,i)=>({v:Math.random()*.4,refrac:0,spikes:0,phase:i*.19}))]));
const activity={eat:0,play:0,rest:0,explore:0},freq={eat:0,play:0,rest:0,explore:0};
const cognitiveBrain=new CognitiveCatBrain();
window.DIGICAT=window.DIGICAT||{};window.DIGICAT.brain=cognitiveBrain;
let brainStimuli={},lastRewardClock=0,liveInstincts=null;
let spikes={eat:0,play:0,rest:0,explore:0};
const goals={eat:new THREE.Vector3(6.25,0,-3.35),play:new THREE.Vector3(-2.1,0,4.1),rest:new THREE.Vector3(2.1,0,3.0),explore:new THREE.Vector3(.2,0,.2)};
function drive(k){const near=(p)=>Math.max(0,1-catRoot.position.distanceTo(p)/3);
return {
eat:clamp(state.hunger*.8+near(goals.eat)*24)/100,
play:clamp(state.curiosity*.56+state.energy*.35+near(goals.play)*25-state.stress*.2)/100,
rest:clamp((100-state.energy)*.74+state.stress*.25+near(goals.rest)*12)/100,
explore:clamp(state.curiosity*.62+state.energy*.19-state.hunger*.17)/100
}[k];}
function neural(dt){
 const toyDistance=catRoot.position.distanceTo(goals.play),foodDistance=catRoot.position.distanceTo(goals.eat);
 const ownerDistance=ownerRoot?catRoot.position.distanceTo(ownerRoot.position):99;
 const soundLevel=brainStimuli.sound||0;
 const near={
  food:Math.max(0,1-foodDistance/5),toy:Math.max(0,1-toyDistance/5),rest:Math.max(0,1-catRoot.position.distanceTo(goals.rest)/5),novelty:.16,
  prey:Math.max(0,1-toyDistance/4),preyMoving:.55,stalk:toyDistance<3.5?Math.max(0,1-toyDistance/3.5):0,
  chase:toyDistance<2.4?Math.max(0,1-toyDistance/2.4)*.65:0,pounce:toyDistance<1.1?.7:0,
  proximity:Math.max(0,1-Math.min(toyDistance,foodDistance)/1.6),
  soundDirection:soundLevel>.08?"front":"none",familiarSound:soundLevel>.08?.45:0,
  ownerRecognized:ownerDistance<3?1-ownerDistance/3:0,socialBond:ownerDistance<2?.45:0,
  groomingNeed:clamp(state.stress/100*.32),mapConfidence:.72,targetDistance:toyDistance/12,jumpReadiness:toyDistance<2?.5:0,routeMemory:.45,
  territoryFamiliarity:.7,territoryIntrusion:0,pain:state.pain??0,threat:state.threat??0,
  foodScent:Math.max(0,1-foodDistance/6), // Distance-based smell proxy, not a measured olfactory sensor.
  scentNovelty:.16,
  bodyAwareness:clamp(catRoot.position.length()/12),problemSolving:clamp((toyDistance>2.8&&toyDistance<4.5)? .35:0),
  attention:{toy:Math.max(0,1-toyDistance/5),food:Math.max(0,1-foodDistance/5),owner:ownerDistance<4?1-ownerDistance/4:0,novelty:.16},
  humanGesture:ownerDistance<3?1-ownerDistance/3:0,preference:Math.max(0,...Object.values(cognitiveBrain.values).map(v=>(v+1)/2)),
  objectId:"play-toy",objectVisible:Math.max(0,1-toyDistance/5),objectDistance:toyDistance/12,positionX:catRoot.position.x,positionZ:catRoot.position.z,mapConfidence:.72,targetVelocity:.35,similarTaskSuccess:Math.max(0,1-toyDistance/6),socialResponse:ownerDistance<3?1-ownerDistance/3:0,uncertainty:toyDistance>5?.7:.25,play:state.curiosity/100,hour:new Date().getHours()+new Date().getMinutes()/60,routineEvent:cognitiveBrain.lastAction,lifeEvent:cognitiveBrain.lastAction,sleeping:cognitiveBrain.lastAction==="rest"&&state.energy<35,sleepDepth:cognitiveBrain.snapshot().sleep.pressure,manipulatedObject:"play-toy",manipulation:toyDistance<1.15,manipulationSuccess:toyDistance<.75?1:0,communicationResponse:ownerDistance<3?1-ownerDistance/3:0,safeExploration:.72,personId:"owner",personEvent:ownerDistance<2?"owner-nearby":"",
  expectation:Math.abs(cognitiveBrain.lastPredictionError),socialObservation:0,impulseControl:1-clamp(state.stress/100)*.55
 };
 // Scene-derived proxies: target proximity drives visual-attention input; food distance drives the smell proxy. No line-of-sight test.
 brainStimuli=mergeSceneSensoryInputs(near,brainStimuli);
 const best=cognitiveBrain.step(dt,state,near,brainStimuli);
 brainStimuli={};
 const snap=cognitiveBrain.snapshot();liveInstincts=snap.instincts;
 groups.forEach(k=>{
  activity[k]=snap.activity[k];freq[k]=snap.rates[k];spikes[k]=snap.spikes[k];
  const cells=cognitiveBrain.populations[k];
  neurons[k].forEach((cell,i)=>{const source=cells[i];cell.v=source.v;cell.refrac=source.refrac;cell.spikes=source.spikes;});
 });
 return best.toUpperCase();
}
function labelAction(k){return ({EAT:"Yemek",PLAY:"Oyun",REST:"Dinlenme",EXPLORE:"Keşif"})[k]||k;}
function goal(k){targetPos=goals[k.toLowerCase()]?.clone()||goals.explore.clone();$("target").textContent=labelAction(k);}
function command(k){if(k==="pet"){state.stress=clamp(state.stress-12);state.curiosity=clamp(state.curiosity+2);cognitiveBrain.stimulate("touch",.75);cognitiveBrain.learn("rest",.12);$("target").textContent="Sevildi · dokunma girdisi işlendi";return;}action=k.toUpperCase();goal(action);}
$("feed").addEventListener("click",()=>command("eat"));$("play").addEventListener("click",()=>command("play"));$("rest").addEventListener("click",()=>command("rest"));$("pet").addEventListener("click",()=>command("pet"));
$("auto").addEventListener("click",()=>{mode="auto";$("auto").classList.add("selected");$("manual").classList.remove("selected");$("modeHelp").textContent="Kedi, sinir ağı modelinin hesapladığı eyleme göre evde dolaşır.";});
$("manual").addEventListener("click",()=>{mode="manual";targetPos=null;$("manual").classList.add("selected");$("auto").classList.remove("selected");$("modeHelp").textContent="WASD/ok tuşları veya 3D zemine tıklayarak yönlendir. Eylem düğmeleri de kullanılabilir.";});
$("pause").addEventListener("click",()=>{paused=!paused;$("pause").textContent=paused?"▶ Devam et":"Ⅱ Duraklat";$("liveText").textContent=paused?"Duraklatıldı":"Canlı simülasyon";});
$("reset").addEventListener("click",()=>{state={hunger:48,energy:76,curiosity:62,stress:18};catRoot.position.set(-2.4,0,.8);targetPos=null;action="EXPLORE";groups.forEach(k=>{activity[k]=0;freq[k]=0;spikes[k]=0;neurons[k].forEach(n=>{n.v=0;n.refrac=0;n.spikes=0;});});});

window.addEventListener("keydown",e=>{if(["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName))return;const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys.add(k);e.preventDefault();}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
// Keyboard movement is not treated as an acoustic event; sound input remains reserved for real audio sources.
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
renderer.domElement.addEventListener("pointerup",e=>{if(cameraMode!=="free"||dragging||mode!=="manual")return;const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const p=new THREE.Vector3();if(raycaster.ray.intersectPlane(floorPlane,p)){targetPos.set(clamp(p.x,-8,8),0,clamp(p.z,-6,6));$("target").textContent="Seçilen zemin noktası";}});
// Basit fizik çarpışmaları: kedinin mobilyaların ve dış duvarların içinden geçmesini engeller.
const solidRects=[
 {x1:-6.8,x2:-3.2,z1:-2.0,z2:-.15}, // kanepe
 {x1:-6.15,x2:-3.45,z1:1.25,z2:2.75}, // sehpa
 {x1:-8.35,x2:-7.65,z1:-6.25,z2:-3.55}, // kitaplık
 {x1:1.35,x2:8.05,z1:-6.05,z2:-4.72}, // mutfak tezgahi
 {x1:7.15,x2:8.65,z1:-4.15,z2:-2.45}, // buzdolabi
 {x1:3.25,x2:6.95,z1:3.55,z2:6.25}, // yatak
 {x1:7.05,x2:8.15,z1:3.35,z2:4.45}, // komodin
 {x1:-8.0,x2:-7.25,z1:4.25,z2:5.4} // salon bitkisi
];
function canOccupy(x,z){const r=.22;if(x < -8.35+r || x > 8.35-r || z < -6.35+r || z > 6.35-r)return false;return !solidRects.some(o=>x+r>o.x1&&x-r<o.x2&&z+r>o.z1&&z-r<o.z2);}
function moveCat(dx,dz){const x=catRoot.position.x,z=catRoot.position.z;let moved=false;if(canOccupy(x+dx,z)){catRoot.position.x=x+dx;moved ||= Math.abs(dx)>0;}if(canOccupy(catRoot.position.x,z+dz)){catRoot.position.z=z+dz;moved ||= Math.abs(dz)>0;}return moved;}
function moveKeys(dt){if(!keys.size)return;let f=0,s=0;if(keys.has("w")||keys.has("arrowup"))f-=1;if(keys.has("s")||keys.has("arrowdown"))f+=1;if(keys.has("a")||keys.has("arrowleft"))s-=1;if(keys.has("d")||keys.has("arrowright"))s+=1;const v=new THREE.Vector3(s,0,f);if(v.lengthSq()){v.normalize().multiplyScalar(dt*3.3);if(cameraMode==="cat"||cameraMode==="owner"){const rot=new THREE.Matrix4().makeRotationY(yaw);v.applyMatrix4(rot);}if(moveCat(v.x,v.z))catRoot.rotation.y=Math.atan2(v.x,v.z)+Math.PI;}}
function update(dt){
 sim+=dt;let moving=false;
 const neuralPick=neural(dt);
 if(mode==="manual"){
  autoDecisionClock=0;moveKeys(dt);
  if(targetPos){const d=new THREE.Vector3(targetPos.x-catRoot.position.x,0,targetPos.z-catRoot.position.z);if(d.length()<.12){targetPos=null;}else{d.normalize();moving=moveCat(d.x*dt*2.4,d.z*dt*2.4);catRoot.rotation.y=Math.atan2(d.x,d.z)+Math.PI;if(!moving)targetPos=null;}}
 }else{
  autoDecisionClock+=dt;
  if(targetPos){
   const d=new THREE.Vector3(targetPos.x-catRoot.position.x,0,targetPos.z-catRoot.position.z);
   if(d.length()<.42){targetPos=null;autoDecisionClock=0;}
   else{d.normalize();moving=moveCat(d.x*dt*2.0,d.z*dt*2.0);catRoot.rotation.y=Math.atan2(d.x,d.z)+Math.PI;if(!moving){targetPos=null;autoDecisionClock=1.8;}}
  }else if(mode==="auto"&&autoDecisionClock>2.2){action=neuralPick;goal(action);autoDecisionClock=0;}
 }
 if(!paused){
  if(Math.floor(sim*2)!==Math.floor((sim-dt)*2)){state.hunger=clamp(state.hunger+.34);if(moving)state.energy=clamp(state.energy-.12);}
  if(!moving&&action==="REST"&&catRoot.position.distanceTo(goals.rest)<1.2)state.energy=clamp(state.energy+dt*5);
  if(!moving&&action==="EAT"&&catRoot.position.distanceTo(goals.eat)<1.2)state.hunger=clamp(state.hunger-dt*7);
  if(!moving&&action==="PLAY"&&catRoot.position.distanceTo(goals.play)<1.2){state.curiosity=clamp(state.curiosity-dt*3);state.energy=clamp(state.energy-dt*1.5);}
   if(!moving&&sim-lastRewardClock>2){if(action==="EAT"&&catRoot.position.distanceTo(goals.eat)<1.2)cognitiveBrain.learn("eat",.18);if(action==="PLAY"&&catRoot.position.distanceTo(goals.play)<1.2)cognitiveBrain.learn("play",.12);if(action==="REST"&&catRoot.position.distanceTo(goals.rest)<1.2){cognitiveBrain.learn("rest",.16);if(state.energy>72)cognitiveBrain.consolidateSleep();}lastRewardClock=sim;}
  if(catMixer)catMixer.update(dt);if(ownerMixer)ownerMixer.update(dt);
  // Procedural animation layer for GLB files without a skeleton.
  const catSleeping=action==="REST"&&!moving&&catRoot.position.distanceTo(goals.rest)<1.3;
  const catEating=action==="EAT"&&!moving&&catRoot.position.distanceTo(goals.eat)<1.3;
  const catPlaying=action==="PLAY";
   const instincts=liveInstincts||{};
   const hunting=instincts.hunting||{},soundCue=instincts.sound||{},danger=instincts.threatPain||{},grooming=instincts.grooming||{};
   const stalking=hunting.phase==="stalk"||hunting.phase==="chase",pouncing=hunting.phase==="pounce";
  if(catBody.visible){
   const playfulHop=catPlaying?Math.max(0,Math.sin(sim*5.5))**5*.38:0;
   catBody.position.y=Math.sin(sim*(catSleeping?1.7:catPlaying?9:5))*(catSleeping?.008:catPlaying?.045:moving?.035:.018)+playfulHop+(pouncing?Math.max(0,Math.sin(sim*12))*.16:0);
   catBody.rotation.z=catSleeping?-.09:catEating?-.12:stalking?-.16:catPlaying?Math.sin(sim*5.5)*.12:moving?Math.sin(sim*11)*.035:Math.sin(sim*1.8)*.012;
   catBody.rotation.x=catPlaying?Math.sin(sim*5.5)*.08:catEating?Math.sin(sim*4)*.025:0;
   catBody.scale.y=.78*(catSleeping?1.04:1+Math.sin(sim*2.4)*.012);
   catLegs.forEach((leg,i)=>{leg.pivot.rotation.x=catSleeping?-.48:stalking?-.22:moving?Math.sin(sim*9+i*Math.PI)*.62:catPlaying?Math.sin(sim*7+i)*.28:Math.sin(sim*1.8+i)*.025;});
   const blink=Math.pow(Math.max(0,Math.cos(sim*.83+1.1)),42);
   catEyes.forEach(eye=>eye.scale.y=.066*(1-.92*blink));
   tailPivot.rotation.x=catSleeping?-.12:danger.avoidance>.55?.55:Math.sin(sim*(catPlaying||hunting.chase>.4?5:2.8))*(catPlaying?.7:hunting.chase>.4?.55:.35);
   tailPivot.rotation.z=Math.sin(sim*(catPlaying?4:1.5))*(catPlaying?.35:.15)+(danger.avoidance||0)*.22;
    catHead.rotation.x=(catSleeping?.08:0)+(stalking?.13:0)+(grooming.activity||0)*.16;catHead.rotation.y=soundCue.direction==="left"?-.22*soundCue.orienting:soundCue.direction==="right"?.22*soundCue.orienting:0;
    earPivots.forEach(e=>{e.pivot.rotation.z=e.side*((soundCue.orienting||0)*.24+(danger.avoidance||0)*.12);});
  }
  if(catBodyController&&importedCat){
   const soundDirection=liveInstincts?.sound?.direction==="left"?-1:liveInstincts?.sound?.direction==="right"?1:0;
   const signals={action:String(action||"").toLowerCase(),moving, sleeping:catSleeping,eating:catEating,
    fear:Math.max(clamp(state.stress/100,0,1),clamp(liveInstincts?.threatPain?.avoidance||0,0,1)),
    curiosity:clamp(state.curiosity/100,0,1),playfulness:catPlaying?0.8:clamp(liveInstincts?.hunting?.chase||0,0,1),
    alertness:clamp(liveInstincts?.sound?.orienting||0,0,1),soundDirection,lookDirection:soundDirection,
    grooming:clamp(liveInstincts?.grooming?.activity||0,0,1),
    startle:clamp(liveInstincts?.threatPain?.avoidance||0,0,1)};
   if(catBodyController.mode==="advanced")catBodyController.applyBrainSignals(signals,dt);
   else {
    catBodyController.applyBrainSignals(signals,dt);
    if(!catMixer)animateRig(catRig,sim,moving,catPlaying,liveInstincts);
   }
   if(catExpressionEngine)catExpressionEngine.update(signals,dt);
  }else animateRig(catRig,sim,moving,catPlaying,liveInstincts);
  if(importedCat){
   const importedHop=catPlaying?Math.max(0,Math.sin(sim*5.5))**5*.34:0;
   importedCat.position.y=importedBaseY+Math.sin(sim*(catSleeping?1.7:catPlaying?9:5))*(catSleeping?.006:catPlaying?.035:moving?.025:.012)+importedHop;
   importedCat.rotation.z=catSleeping?-.075:catEating?-.1:catPlaying?Math.sin(sim*5.5)*.11:moving?Math.sin(sim*11)*.025:Math.sin(sim*1.8)*.01;
   importedCat.rotation.x=catEating?Math.sin(sim*5)*.025:catPlaying?Math.sin(sim*5.5)*.075:0;
   const breathe=1+Math.sin(sim*2.4)*.006;
   importedCat.scale.y=importedCat.scale.x*breathe;
  }
  if(ownerRoot){
   const ownerWalking=moving||keys.size>0;
   ownerRoot.position.y=ownerWalking?Math.abs(Math.sin(sim*8))*.045:Math.sin(sim*2)*.012;
   ownerRoot.rotation.z=ownerWalking?Math.sin(sim*8)*.018:Math.sin(sim*1.4)*.008;
   ownerRoot.rotation.y=Math.PI/2+(ownerWalking?Math.sin(sim*4)*.035:Math.sin(sim*.55)*.055);
   animateRig(ownerRig,sim,ownerWalking,false);
   const fallback=ownerRoot.children.find(child=>child.userData.fallbackArms);if(fallback?.visible&&fallback.userData.fallbackArms){fallback.userData.fallbackArms.forEach((arm,i)=>{arm.rotation.z=Math.sin(sim*1.7+i*Math.PI)*.035+(ownerWalking?Math.sin(sim*7+i*Math.PI)*.32:0);});}
  }
 }
 updateHUD();updateCamera(moving);updateBrain();
}
function updateHUD(){
 for(const k of ["hunger","energy","curiosity","stress"]){$(k+"Num").textContent=Math.round(state[k])+"%";$(k+"Bar").style.width=state[k]+"%";}
 let msg=state.hunger>70?"Açlık değişkeni yüksek; EAT eylemine giden girdi artıyor.":state.energy<30?"Enerji ihtiyacı artmış durumda; REST grubunun etkinliği yükselebilir.":state.stress>60?"Stres girdisi yüksek; dinlenme davranışı destekleniyor.":state.curiosity>65?"Merak girdisi yüksek; keşif ve oyun kararları güçlenebilir.":"Model değişkenleri orta aralıkta; eylem seçimi sinir gruplarının toplam etkinliğine göre yapılıyor.";
 $("interpret").textContent=msg;$("roomName").textContent=catRoot.position.z>2.5?"Yatak odası":catRoot.position.x>0&&catRoot.position.z<0?"Mutfak":"Salon";
 $("position").textContent="x: "+catRoot.position.x.toFixed(1)+" · z: "+catRoot.position.z.toFixed(1);
}
function updateBrain(){
 const all=document.querySelectorAll(".neurons");
 if(all.length){all[0].innerHTML="";groups.forEach(k=>neurons[k].forEach(cell=>{const e=document.createElement("i");if(cell.refrac>0||cell.v>.8)e.className="on";all[0].appendChild(e);}));}
 const best=cognitiveBrain.lastAction;
 groups.forEach(k=>{const el=document.querySelector('[data-group="'+k+'"]');el.classList.toggle("active",k===best);$(k+"Bar").style.width=(activity[k]*100)+"%";$(k+"Rate").textContent=freq[k].toFixed(1)+" Hz · "+neurons[k].reduce((s,n)=>s+n.spikes,0)+" spike";});
 const label={eat:"Yemek",play:"Oyun",rest:"Dinlenme",explore:"Keşif"};
 const reason={eat:"Hipotalamik açlık girdisi, koku/görsel mama ipuçları ve öğrenilmiş ödül bağları EAT nüfusunu etkiliyor.",play:"Merak, oyuncak algısı ve enerji durumu PLAY nüfusunun etkinliğini etkiliyor.",rest:"Enerji ihtiyacı, stres ve uyku baskısı REST nüfusunu öne çıkarabiliyor.",explore:"Merak, yenilik algısı ve önceki deneyim izleri keşif kararını etkiliyor."};
 $("decisionTitle").textContent=label[best];$("decisionReason").textContent=reason[best]+" Açıklama hesaplamalı model özetidir; gerçek düşünce veya bilinç kanıtı değildir.";
 const card=document.querySelector(".brain-card");
 if(card&&!document.getElementById("regionMap")){
  const panel=document.createElement("div");panel.className="region-panel";panel.innerHTML='<div class="region-head"><b>14 İŞLEVSEL BÖLGE GÖSTERGESİ</b><small id="brainMemory">Hafıza: 0</small></div><div class="region-map" id="regionMap"></div><p class="region-foot">Bağlantı ağı bilimsel işlevlerden esinlenen araştırma prototipidir; ölçülmüş kedi bağlantı ağı değildir.</p>';
  card.appendChild(panel);
  const style=document.createElement("style");style.textContent='.region-panel{margin-top:18px;padding-top:15px;border-top:1px solid #ffffff16}.region-head{display:flex;justify-content:space-between;align-items:center;color:#c8d9e3;font-size:10px;letter-spacing:1px}.region-head small{color:#82c8b4;letter-spacing:0}.region-map{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:12px}.region-cell{background:#102231;border:1px solid #ffffff10;border-radius:9px;padding:8px;min-width:0}.region-cell span{display:block;font-size:9px;color:#a9bdc8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.region-cell i{display:block;height:4px;background:#263e4d;border-radius:8px;margin-top:7px;overflow:hidden}.region-cell i b{display:block;height:100%;background:linear-gradient(90deg,#57a89c,#a8d7b4);border-radius:8px}.region-foot{font-size:9px;color:#78909f;line-height:1.5;margin:10px 0 0}@media(max-width:640px){.region-map{grid-template-columns:repeat(2,minmax(0,1fr))}}';document.head.appendChild(style);
  Object.entries(REGION_LABELS).forEach(([key,name])=>{const e=document.createElement("div");e.className="region-cell";e.innerHTML='<span>'+name+'</span><i><b id="region-'+key+'"></b></i>';document.getElementById("regionMap").appendChild(e);});
 }
 const snap=cognitiveBrain.snapshot();
 Object.entries(snap.regions).forEach(([key,value])=>{const bar=document.getElementById("region-"+key);if(bar)bar.style.width=(value*100)+"%";});
 const memory=document.getElementById("brainMemory");if(memory)memory.textContent="Uzun hafıza: "+snap.memories+" · Uyku tekrarları: "+snap.replayed;
 if(card&&!document.getElementById("cognitionMap")){
  const panel=document.createElement("div");panel.className="region-panel";panel.innerHTML='<div class="region-head"><b>İLERİ BİLİŞSEL SİSTEMLER</b><small id="cognitionFocus">Odak: —</small></div><div class="cognition-map" id="cognitionMap"></div><p class="region-foot">Canlı göstergeler oyun girdilerinden türetilen hesaplamalı davranış sinyalleridir; bilinç veya gerçek beyin ölçümü değildir.</p>';
  card.appendChild(panel);
  const style=document.createElement("style");style.textContent='.cognition-map{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:12px}.cognition-cell{background:#102231;border:1px solid #ffffff10;border-radius:9px;padding:8px;min-width:0}.cognition-cell span{display:block;font-size:9px;color:#a9bdc8}.cognition-cell i{display:block;height:4px;background:#263e4d;border-radius:8px;margin-top:7px;overflow:hidden}.cognition-cell i b{display:block;height:100%;background:linear-gradient(90deg,#6b9ed0,#8bd1bd);border-radius:8px}';document.head.appendChild(style);
  const names={bodyAwareness:"Beden farkındalığı",problemSolving:"Problem çözme",attention:"Dikkat ve odak",longTermMemory:"Uzun süreli hafıza",curiosity:"Merak",humanGesture:"İnsan hareketleri",preference:"Tercih",expectation:"Beklenti / sürpriz",socialLearning:"Sosyal öğrenme",impulseControl:"Dürtü kontrolü"};
  Object.entries(names).forEach(([key,name])=>{const e=document.createElement("div");e.className="cognition-cell";e.innerHTML='<span>'+name+'</span><i><b id="cognition-'+key+'"></b></i>';document.getElementById("cognitionMap").appendChild(e);});
 }
 Object.entries(snap.cognition||{}).forEach(([key,value])=>{if(typeof value==="number"){const bar=document.getElementById("cognition-"+key);if(bar)bar.style.width=(value*100)+"%";}});
 const focus=document.getElementById("cognitionFocus");if(focus&&snap.cognition)focus.textContent="Odak: "+snap.cognition.focus;
 if(card&&!document.getElementById("networkIntegrationMap")){
  const panel=document.createElement("div");panel.className="region-panel";panel.innerHTML='<div class="region-head"><b>SİNİRSEL AĞ ENTEGRASYONU</b><small id="networkFocus">Odak: —</small></div><div class="cognition-map" id="networkIntegrationMap"></div><p class="region-foot" id="networkFeedback">Bantlar ve senkronizasyon hesaplamalı göstergelerdir; EEG ölçümü değildir.</p>';
  card.appendChild(panel);
  const style=document.createElement("style");style.textContent='.network-band{display:flex;align-items:center;gap:7px}.network-band span{width:42px;color:#a9bdc8;font-size:9px}.network-band i{display:block;flex:1;height:4px;background:#263e4d;border-radius:8px;overflow:hidden}.network-band i b{display:block;height:100%;background:linear-gradient(90deg,#6b9ed0,#8bd1bd)}';document.head.appendChild(style);
  for(const band of ["delta","theta","alpha","beta","gamma"]){const e=document.createElement("div");e.className="cognition-cell";e.innerHTML='<div class="network-band"><span>'+band.toUpperCase()+'</span><i><b id="network-band-'+band+'"></b></i></div>';document.getElementById("networkIntegrationMap").appendChild(e);}
 }
 const network=snap.networkIntegration||{};
 for(const [band,value] of Object.entries(network.bandPower||{})){const bar=document.getElementById("network-band-"+band);if(bar)bar.style.width=(Math.max(0,Math.min(1,value))*100)+"%";}
 const networkFocus=document.getElementById("networkFocus");if(networkFocus)networkFocus.textContent="Odak: "+(network.attention?.focus||"—")+" · "+Math.round((network.attention?.strength||0)*100)+"%";
 const networkFeedback=document.getElementById("networkFeedback");if(networkFeedback)networkFeedback.textContent="Ağ uyumu: "+Math.round((network.coherence?.global||0)*100)+"% · Faz kilidi: "+Math.round((network.coherence?.phaseLocking||0)*100)+"% · Baskın ritim göstergesi: "+(network.last?.dominantBand||"—")+" · Motor-duyu döngüsü: "+Math.round((network.sensorimotor?.closedLoop||0)*100)+"% · Tahmin hatası: "+Math.round((network.prediction?.error||0)*100)+"%";
 if(card&&!document.getElementById("worldLearningMap")){
  const panel=document.createElement("div");panel.className="region-panel";panel.innerHTML='<div class="region-head"><b>DÜNYA MODELİ VE ÖĞRENME</b><small id="worldEvents">Olay: —</small></div><div class="cognition-map" id="worldLearningMap"></div><div class="region-head" style="margin-top:12px"><b>KİŞİLİK PROFİLİ</b><small id="worldMapInfo">Harita: —</small></div><div class="cognition-map" id="personalityMap"></div>';
  card.appendChild(panel);
  const names={objectPermanence:"Nesne devamlılığı",causeEffectLearning:"Neden-sonuç",generalization:"Genelleme",worldModel:"Dünya modeli",motionPrediction:"Hareket tahmini",socialFeedback:"Sosyal geri bildirim",multisensoryFusion:"Çoklu duyu",uncertainty:"Belirsizlik",habitStrength:"Alışkanlık gücü"};
  const make=(root,items,prefix)=>Object.entries(items).forEach(([key,name])=>{const e=document.createElement("div");e.className="cognition-cell";e.innerHTML='<span>'+name+'</span><i><b id="'+prefix+key+'"></b></i>';document.getElementById(root).appendChild(e);});
  make("worldLearningMap",names,"world-");
  make("personalityMap",{curiosity:"Merak",courage:"Cesaret",playfulness:"Oyunculuk",sociability:"Sosyallik",caution:"Temkinlilik"},"personality-");
 }
 const world=snap.worldLearning||{};
 Object.entries(world).forEach(([key,value])=>{if(typeof value==="number"){const bar=document.getElementById("world-"+key);if(bar)bar.style.width=(value*100)+"%";}});
 Object.entries(world.personality||{}).forEach(([key,value])=>{const bar=document.getElementById("personality-"+key);if(bar)bar.style.width=(value*100)+"%";});
 const worldEvents=document.getElementById("worldEvents");if(worldEvents)worldEvents.textContent="Olay: "+((world.events||[]).join(", ")||"—");
 const mapInfo=document.getElementById("worldMapInfo");if(mapInfo&&world.map)mapInfo.textContent="Harita güveni: "+Math.round(world.map.confidence*100)+"%";
 if(card&&!document.getElementById("lifeExperienceMap")){
  const panel=document.createElement("div");panel.className="region-panel";panel.innerHTML='<div class="region-head"><b>YAŞAM DENEYİMİ VE GÜNLÜK RUTİN</b><small id="lifePhase">—</small></div><div class="cognition-map" id="lifeExperienceMap"></div><div class="region-head" style="margin-top:12px"><b>GEÇMİŞ DENEYİMLER</b><small id="lifeHistory">0 kayıt</small></div><p class="region-foot" id="lifeDreams">Rüya benzeri kayıt: 0</p>';
  card.appendChild(panel);
  const names={dreamActivity:"Rüya simülasyonu",timeAwareness:"Zaman algısı",routineLearning:"Günlük rutin",objectManipulation:"Nesne etkileşimi",communicationLoop:"İletişim döngüsü",explorationStrategy:"Keşif stratejisi",stressRecovery:"Stres toparlanması",personContext:"Kişi bağlamı",behaviorChaining:"Davranış zinciri",development:"Gelişim geçmişi"};
  Object.entries(names).forEach(([key,name])=>{const e=document.createElement("div");e.className="cognition-cell";e.innerHTML='<span>'+name+'</span><i><b id="life-'+key+'"></b></i>';document.getElementById("lifeExperienceMap").appendChild(e);});
 }
 const life=snap.lifeExperience||{};
 Object.entries(life).forEach(([key,value])=>{if(typeof value==="number"){const bar=document.getElementById("life-"+key);if(bar)bar.style.width=(value*100)+"%";}});
 const phase=document.getElementById("lifePhase");if(phase)phase.textContent=(life.dayPhase||"—")+" · "+Math.floor(life.hour||0)+":00";
 const history=document.getElementById("lifeHistory");if(history)history.textContent=(life.recentHistory||[]).length+" kayıt · "+Object.keys(life.people||{}).length+" kişi";
 const dreams=document.getElementById("lifeDreams");if(dreams)dreams.textContent="Rüya benzeri kayıt: "+(life.dreams||[]).length+" · Nesne etkileşimi: "+(life.interactionCount||0);
}
function updateCamera(moving){
 if(cameraMode==="free"){orbit.update();return;}
 let pos,dir;
 if(cameraMode==="cat"){pos=catRoot.position.clone().add(new THREE.Vector3(0,.62,0));dir=new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);dir.y=Math.sin(pitch);dir.normalize();}
 else{const anchor=ownerRoot?ownerRoot.position.clone():ownerAnchor.clone();pos=anchor.clone().add(new THREE.Vector3(0,1.55,0));dir=new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);dir.y=Math.sin(pitch);dir.normalize();}
 camera.position.copy(pos);camera.lookAt(pos.clone().add(dir.multiplyScalar(3)));
}
function resize(){const w=$("viewport").clientWidth,h=$("viewport").clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe($("viewport"));resize();
window.DIGICAT={scene,catRoot,body,loader,camera,onFrame:null};
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;if(!paused){update(dt);if(window.DIGICAT?.onFrame)window.DIGICAT.onFrame(dt);}else if(cameraMode==="free")orbit.update();renderer.render(scene,camera);}
$("liveText").textContent="3D simülasyon çalışıyor";requestAnimationFrame(tick);
