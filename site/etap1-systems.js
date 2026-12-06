import * as THREE from "three";

(() => {
  "use strict";
  const api = window.DIGICAT;
  if (!api) { console.error("DIGI-CAT core API not ready"); return; }
  const { scene, catRoot, body, loader } = api;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mat = (color, roughness=.22, metalness=.05, transmission=0) =>
    new THREE.MeshPhysicalMaterial({color, roughness, metalness, transmission, transparent: transmission>0, opacity: transmission>0?.72:1, thickness:.22, ior:1.45, clearcoat:.8});
  const props = [];
  let day = 1, ageDays = 56, gameMinutes = 8*60, lastClock = performance.now();
  let paused = false;
  const DAY_SECONDS = 24*60; // one simulated day per 24 real minutes
  const ageStartDays = 56, adultDays = 540;
  const ui = document.createElement("section");
  ui.className = "card etap1-panel";
  ui.innerHTML = `
    <div class="card-head"><div><span>07 / ETAP 1 · YAŞAM FİZİĞİ</span><h3>Yaşam takvimi ve fizik</h3></div><small class="live-tag">AKTİF</small></div>
    <div class="life-grid">
      <div><small>YAŞ</small><b id="lifeAge">8 hafta</b></div>
      <div><small>GÜN</small><b id="lifeDay">1</b></div>
      <div><small>SAAT</small><b id="lifeTime">08:00</b></div>
      <div><small>GELİŞİM</small><b id="lifeStage">Yavru</b></div>
    </div>
    <div class="growth-track"><i id="growthFill"></i></div>
    <div class="life-actions">
      <label>Karakter görünümü
        <select id="lifeGender"><option value="female">Kadın görünüm tercihi</option><option value="male">Erkek görünüm tercihi</option></select>
      </label>
      <label>İnsan modeli
        <select id="lifeHuman"><option value="a">Model A</option><option value="b">Model B</option></select>
      </label>
      <label class="life-check"><input id="lifePause" type="checkbox"> Yaş ilerlemesini durdur</label>
    </div>
    <p class="life-note">Zaman hızlandırılmıştır: 24 gerçek dakika = 1 simülasyon günü. Kedi gelişimi 8 haftalık yavruluktan yaklaşık 18 aylık yetişkinliğe ilerler. 24 gerçek dakika = 1 simülasyon günü olduğundan yaş hızlandırılmıştır. Erkek/kadın seçimi şimdilik tercihi kaydeder; mevcut insan GLB dosyalarının cinsiyeti ve rig durumu doğrulanmadı.</p>
    <div class="physics-tools"><b>Fizik nesneleri</b><span>Masadaki bardağa tıkla veya kediyi yaklaştır: düşme, çarpışma ve sekme.</span></div>
  `;
  const labGrid = document.querySelector(".lab-grid");
  if (labGrid) labGrid.insertAdjacentElement("afterend", ui);
  const style = document.createElement("style");
  style.textContent = `
    .etap1-panel{margin-top:15px}.life-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.life-grid>div{padding:10px;background:#0e1b29;border:1px solid #ffffff12;border-radius:10px}.life-grid small{display:block;color:#8da8b8;font-size:8px;letter-spacing:1px}.life-grid b{font-size:13px}.growth-track{height:7px;border-radius:20px;background:#293d51;margin:12px 0;overflow:hidden}.growth-track i{display:block;height:100%;width:0;background:linear-gradient(90deg,#74b6a8,#c4e6a7);border-radius:20px}.life-actions{display:flex;gap:12px;align-items:end;flex-wrap:wrap}.life-actions label{display:grid;gap:5px;color:#9eb5c4;font-size:9px}.life-actions select{background:#0d1b29;border:1px solid #354c61;color:#d8e7eb;padding:8px;border-radius:8px}.life-check{display:flex!important;align-items:center;padding:8px}.life-note,.physics-tools span{display:block;color:#8fa6b7;font-size:9px;line-height:1.6}.physics-tools{padding:10px;background:#1e3442;border-radius:9px}.physics-tools b{display:block;font-size:10px;margin-bottom:3px}.physics-tools span{margin:0}.physics-prop{cursor:grab}.physics-prop:active{cursor:grabbing}@media(max-width:700px){.life-grid{grid-template-columns:repeat(2,1fr)}}
  `;
  document.head.appendChild(style);

  // A small rigid-body layer for interactable household props. Gravity, impact,
  // friction and restitution are explicit and deterministic at fixed substeps.
  const glassMat = mat(0x9bd4e0,.08,.02,.72);
  const ceramicMat = mat(0xf0eee5,.18,.02,0);
  const steelMat = mat(0x9caeb4,.26,.72,0);
  function addProp(name, geometry, material, position, radius, mass, restitution=.28, halfHeight=radius) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.position.copy(position); mesh.castShadow=true; mesh.receiveShadow=true;
    mesh.userData.physicsProp = true; scene.add(mesh);
    props.push({mesh, name, radius, halfHeight, mass, restitution, velocity:new THREE.Vector3(), angular:new THREE.Vector3(), sleeping:true, sleepTimer:0});
    return mesh;
  }
  const cup = addProp("Cam bardak", new THREE.CylinderGeometry(.18,.14,.34,32,1,true), glassMat, new THREE.Vector3(-4.75,.68,2), .19,.24,.22,.17);
  const cupBase = new THREE.Mesh(new THREE.CircleGeometry(.14,32),glassMat);cupBase.rotation.x=-Math.PI/2;cupBase.position.y=-.17;cup.add(cupBase);
  const plate = addProp("Seramik tabak", new THREE.CylinderGeometry(.34,.31,.055,40), ceramicMat, new THREE.Vector3(-4.1,.54,2.1), .35,.38,.12,.03);
  const can = addProp("Metal mama kutusu", new THREE.CylinderGeometry(.13,.13,.28,24), steelMat, new THREE.Vector3(-5.4,.66,2.05), .15,.3,.18,.14);
  const ball = addProp("Oyuncak top", new THREE.SphereGeometry(.16,24,18), mat(0xd18b62,.4), new THREE.Vector3(-3.1,.3,4.1), .16,.12,.62);
  const gravity = new THREE.Vector3(0,-9.81,0);
  function wake(p, impulse) { p.sleeping=false; p.sleepTimer=0; if(impulse)p.velocity.add(impulse); }
  function stepPhysics(dt) {
    const substeps=2, h=dt/substeps;
    for(let s=0;s<substeps;s++) for(const p of props) {
      if(p.sleeping) continue;
      p.velocity.addScaledVector(gravity,h);
      p.mesh.position.addScaledVector(p.velocity,h);
      p.mesh.rotation.x+=p.angular.x*h;p.mesh.rotation.y+=p.angular.y*h;p.mesh.rotation.z+=p.angular.z*h;
      if(p.mesh.position.y<p.radius) {
        p.mesh.position.y=p.radius;
        if(Math.abs(p.velocity.y)>.18)p.velocity.y=-p.velocity.y*p.restitution;else p.velocity.y=0;
        p.velocity.x*=.82;p.velocity.z*=.82;
        p.angular.multiplyScalar(.78);
      }
      // Room bounds behave as solid walls.
      for(const axis of ["x","z"]) {
        const limit=axis==="x"?8.55:6.55;
        if(Math.abs(p.mesh.position[axis])>limit){p.mesh.position[axis]=Math.sign(p.mesh.position[axis])*limit;p.velocity[axis]*=-.35;}
      }
      if(p.velocity.length()<.035 && p.mesh.position.y<=p.halfHeight+.012){p.sleepTimer+=h;if(p.sleepTimer>.8){p.sleeping=true;p.velocity.set(0,0,0);p.angular.set(0,0,0);}}
    }
    // Tabletop support: objects rest on the coffee table, then fall when pushed beyond its edge.\n    for(const p of props) {\n      const x=p.mesh.position.x,z=p.mesh.position.z;\n      const onTable=x>-6.05&&x<-3.55&&z>1.32&&z<2.68;\n      if(onTable&&p.mesh.position.y-p.halfHeight<.49&&p.velocity.y<0){p.mesh.position.y=.49+p.halfHeight;p.velocity.y=-p.velocity.y*p.restitution;if(Math.abs(p.velocity.y)<.2)p.velocity.y=0;p.velocity.x*=.9;p.velocity.z*=.9;}\n    }\n    // Approximate pairwise rigid-body impacts between small loose props.\n    for(let i=0;i<props.length;i++) for(let j=i+1;j<props.length;j++){\n      const a=props[i],b=props[j],delta=new THREE.Vector3().subVectors(b.mesh.position,a.mesh.position);\n      const min=a.radius+b.radius,dist=delta.length();\n      if(dist>0&&dist<min){const n=delta.multiplyScalar(1/dist),overlap=min-dist;a.mesh.position.addScaledVector(n,-overlap*.5);b.mesh.position.addScaledVector(n,overlap*.5);const rel=b.velocity.clone().sub(a.velocity).dot(n);if(rel<0){const impulse=-(1+Math.min(a.restitution,b.restitution))*rel/(1/a.mass+1/b.mass);a.velocity.addScaledVector(n,-impulse/a.mass);b.velocity.addScaledVector(n,impulse/b.mass);a.sleeping=b.sleeping=false;}}\n    }\n    // Cat bumping light objects can knock them off surfaces.
    for(const p of props) {
      const d=new THREE.Vector2(p.mesh.position.x-catRoot.position.x,p.mesh.position.z-catRoot.position.z).length();
      if(d<.62 && p.mesh.position.y<1.25 && p.sleeping) wake(p,new THREE.Vector3((p.mesh.position.x-catRoot.position.x)*1.4,.9,(p.mesh.position.z-catRoot.position.z)*1.4));
    }
  }
  const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
  const canvas=document.querySelector("#viewport canvas");
  if(canvas) canvas.addEventListener("pointerdown",e=>{
    const rect=canvas.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;
    raycaster.setFromCamera(pointer,api.camera);
    const hit=raycaster.intersectObjects(props.map(p=>p.mesh),true)[0];
    if(hit){const p=props.find(x=>x.mesh===hit.object||x.mesh===hit.object.parent);if(p)wake(p,new THREE.Vector3((Math.random()-.5)*1.8,2.2,(Math.random()-.5)*1.8));}
  });

  function growthFactor(days) {
    const t=clamp((days-ageStartDays)/(adultDays-ageStartDays),0,1);
    // Cats grow quickly in the first months, then approach adult size asymptotically.
    return .28 + .72*(1-Math.exp(-3.15*t))/(1-Math.exp(-3.15));
  }
  function updateAge(dt) {
    if(paused)return;
    gameMinutes+=dt*1440/DAY_SECONDS;
    if(gameMinutes>=1440){gameMinutes-=1440;day++;ageDays++;}
    const factor=growthFactor(ageDays);
    catRoot.scale.setScalar(factor);
    const weeks=ageDays/7;
    const stage=ageDays<84?"Yavru":ageDays<180?"Genç":ageDays<365?"Ergen":"Yetişkin";
    $("lifeAge").textContent=weeks<13?Math.round(weeks)+" hafta":(ageDays/30.4375).toFixed(1)+" ay";
    $("lifeDay").textContent=String(day);
    const hh=Math.floor(gameMinutes/60),mm=Math.floor(gameMinutes%60);
    $("lifeTime").textContent=String(hh).padStart(2,"0")+":"+String(mm).padStart(2,"0");
    $("lifeStage").textContent=stage;
    $("growthFill").style.width=(factor*100)+"%";
  }
  $("lifePause").addEventListener("change",e=>paused=e.target.checked);
  $("lifeHuman").addEventListener("change",e=>{const sel=$("ownerModel");if(sel){sel.value=e.target.value;sel.dispatchEvent(new Event("change"));}});
  $("lifeGender").addEventListener("change",e=>{document.documentElement.dataset.characterGender=e.target.value;});
  const baseTick=window.requestAnimationFrame;
  // Hook into the core render loop without replacing its renderer.
  const originalUpdate=api.onFrame;
  api.onFrame=(dt)=>{if(originalUpdate)originalUpdate(dt);if(!paused){updateAge(dt);stepPhysics(Math.min(dt,.05));}};
  // Main loop calls this callback each frame.
  $("liveText").textContent="3D simülasyon + fizik + yaşam takvimi";
  $("modelChip").textContent="Fizik nesneleri aktif · büyüme takvimi aktif";
})();
