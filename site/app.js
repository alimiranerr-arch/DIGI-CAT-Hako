(() => {
  "use strict";
  const canvas = document.getElementById("homeCanvas");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo=0, hi=100) => Math.max(lo, Math.min(hi, v));
  const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

  const places = {
    food:{x:875,y:214,label:"Mama kabı"},
    toy:{x:354,y:510,label:"Oyuncak"},
    bed:{x:674,y:430,label:"Yatak"}
  };
  const initial = () => ({hunger:48,energy:76,curiosity:62,stress:18});
  let state = initial();
  let cat = {x:290,y:340,target:null,speed:116,walk:0,blink:0,tail:0};
  let mode = "auto", paused = false, action = "EXPLORE", manualTask = null;
  let simTime = 0, last = performance.now(), lastDecision = 0, lastReport = 0, lastSecond = 0;
  let output = {eat:0,play:0,rest:0,explore:0};
  let spikes = {eat:0,play:0,rest:0,explore:0};
  let rates = {eat:0,play:0,rest:0,explore:0};
  const neurons = {};
  const groupKeys = ["eat","play","rest","explore"];
  groupKeys.forEach(k => neurons[k] = Array.from({length:5},(_,i)=>({v:0, refractory:0, spikes:0, phase:i*.7})));

  function roomAt(x,y) {
    if (x<485 && y<302) return "Salon";
    if (x<485) return "Salon";
    if (y<292) return "Mutfak";
    return "Yatak odası";
  }
  function nearPlace(p, radius=125) { return Math.max(0,1-dist(cat,p)/radius); }

  function neuralStep(dt) {
    const foodNear = nearPlace(places.food,180);
    const toyNear = nearPlace(places.toy,180);
    const bedNear = nearPlace(places.bed,180);
    const energyNeed = (100-state.energy)/100;
    const drives = {
      eat: clamp(state.hunger*.82 + foodNear*25,0,100)/100,
      play: clamp(state.curiosity*.58 + state.energy*.38 + toyNear*20 - state.stress*.22,0,100)/100,
      rest: clamp(energyNeed*74 + state.stress*.28 + bedNear*12,0,100)/100,
      explore: clamp(state.curiosity*.62 + state.energy*.2 - state.hunger*.18,0,100)/100
    };
    const totalSpikes = {};
    groupKeys.forEach((key,gi)=>{
      let count = 0;
      neurons[key].forEach((n)=>{
        n.refractory = Math.max(0,n.refractory-dt);
        if (n.refractory===0) {
          const current = drives[key] * (1.28 + n.phase*.025);
          n.v += ((-n.v + current*1.65) * dt / .075);
          if (n.v>=1) { n.v=0; n.refractory=.035; n.spikes++; count++; }
        }
      });
      totalSpikes[key]=count;
      spikes[key] += count;
      rates[key] = rates[key]*.86 + (count/(neurons[key].length*dt))*.14;
      output[key] = Math.min(1, rates[key]/22);
    });
    return {drives,foodNear,toyNear,bedNear,totalSpikes};
  }

  let latest = neuralStep(.02);
  function chooseAction() {
    const sorted = groupKeys.slice().sort((a,b)=>output[b]-output[a]);
    return sorted[0];
  }
  function targetFor(key) {
    if(key==="eat") return {x:places.food.x-32,y:places.food.y+25};
    if(key==="play") return {x:places.toy.x-25,y:places.toy.y-10};
    if(key==="rest") return {x:places.bed.x+28,y:places.bed.y+25};
    const regions = [{x:150,y:220},{x:400,y:170},{x:575,y:195},{x:830,y:360},{x:400,y:535},{x:760,y:540}];
    let p=regions[Math.floor(Math.random()*regions.length)];
    return {x:p.x,y:p.y};
  }
  function setGoal(point, label) {
    cat.target={x:clamp(point.x,45,955),y:clamp(point.y,45,575)};
    if(label) $("taskText").textContent=label;
  }
  function command(key) {
    if(key==="eat"){manualTask="eat";setGoal(targetFor("eat"),"Mama kabına gidiyor");}
    if(key==="play"){manualTask="play";setGoal(targetFor("play"),"Oyuncağa gidiyor");}
    if(key==="rest"){manualTask="rest";setGoal(targetFor("rest"),"Yatağa gidiyor");}
    if(key==="explore"){manualTask=null;setGoal(targetFor("explore"),"Serbest dolaşma");}
    if(key==="pet"){state.stress=clamp(state.stress-12);state.curiosity=clamp(state.curiosity+2);$("taskText").textContent="Sevildi · stres azaldı";flashSummary("Dokunma etkileşimi modelin stres değişkenini azalttı.");renderStats();}
  }
  function move(dt) {
    if(!cat.target) return false;
    const dx=cat.target.x-cat.x,dy=cat.target.y-cat.y,d=Math.hypot(dx,dy);
    if(d<3){cat.x=cat.target.x;cat.y=cat.target.y;cat.target=null;return false;}
    const step=Math.min(d,cat.speed*dt);
    cat.x+=dx/d*step;cat.y+=dy/d*step;cat.walk+=dt*12;return true;
  }
  function updateState(dt) {
    simTime+=dt;
    if(simTime-lastSecond>=1){
      lastSecond=simTime;
      state.hunger=clamp(state.hunger+.42);
      if(cat.target){state.energy=clamp(state.energy-.24);state.curiosity=clamp(state.curiosity-.08);}
      if(action==="REST" && !cat.target && cat.x>560 && cat.y>330){state.energy=clamp(state.energy+1.15);state.stress=clamp(state.stress-.24);}
      if(action==="EAT" && !cat.target && dist(cat,places.food)<100){state.hunger=clamp(state.hunger-1.8);}
      if(action==="PLAY" && !cat.target && dist(cat,places.toy)<110){state.curiosity=clamp(state.curiosity-1.0);state.energy=clamp(state.energy-.25);state.stress=clamp(state.stress-.25);}
      if(action==="EXPLORE" && !cat.target) state.curiosity=clamp(state.curiosity+.16);
      if(!cat.target && mode==="auto" && simTime-lastDecision>1.4){
        const next=chooseAction();
        if(next!==action || simTime-lastDecision>4){
          action=next;setGoal(targetFor(next.toLowerCase()),"Otonom: "+actionLabel(next));
        }
        lastDecision=simTime;
      }
    }
  }
  function actionLabel(k){return ({EAT:"Yemek",PLAY:"Oyun",REST:"Dinlenme",EXPLORE:"Keşif"})[k]||k;}
  function flashSummary(msg){$("stateSummary").textContent=msg;}
  function renderStats(){
    const labels=["hunger","energy","curiosity","stress"];
    const names=["Açlık","Enerji","Merak","Stres"];
    labels.forEach((k,i)=>{$(k+"Value").textContent=Math.round(state[k])+"%";$(k+"Bar").style.width=state[k]+"%";});
    const need=100-state.energy;
    let summary="";
    if(state.hunger>70) summary="Açlık değişkeni yüksek. Modelde yemek davranışını destekleyen girdi güçleniyor.";
    else if(state.energy<28) summary="Enerji seviyesi düşük. Dinlenme grubuna giden enerji ihtiyacı girdisi yükseliyor.";
    else if(state.stress>60) summary="Stres değişkeni yüksek. Modelin dinlenme/rahatlama yönündeki girdisi artıyor.";
    else if(state.curiosity>65) summary="Merak değişkeni yüksek. Model çevreyi keşfetme veya oyun eylemlerine daha fazla ağırlık verebilir.";
    else summary="Değişkenler dengeli aralıkta. Karar, mevcut girdilerin ve nöron etkinliklerinin toplamına göre belirleniyor.";
    flashSummary(summary);
    $("inputHunger").style.width=state.hunger+"%";
    $("inputEnergy").style.width=need+"%";
    $("inputCuriosity").style.width=state.curiosity+"%";
    $("inputStress").style.width=state.stress+"%";
  }
  function renderDecision(){
    const best=groupKeys.slice().sort((a,b)=>output[b]-output[a])[0].toUpperCase();
    const titles={EAT:"Yemek",PLAY:"Oyun",REST:"Dinlenme",EXPLORE:"Keşif"};
    const icons={EAT:"♨",PLAY:"✳",REST:"☾",EXPLORE:"⌕"};
    const reasons={
      EAT:"Açlık girdisi ve mama kabına yakınlık, EAT nöron grubunun etkinliğini artırıyor.",
      PLAY:"Merak ve enerji değerleri ile oyuncak yakınlığı, PLAY grubunda daha güçlü etkinlik oluşturuyor.",
      REST:"Enerji ihtiyacı ve stres girdileri, REST grubunu diğer seçeneklere göre öne çıkarıyor.",
      EXPLORE:"Merak ve kullanılabilir enerji girdileri, EXPLORE grubunda daha yüksek etkinlik oluşturuyor."
    };
    $("decisionTitle").textContent=titles[best];
    $("decisionSymbol").textContent=icons[best];
    $("decisionReason").textContent=reasons[best]+" Bu açıklama model hesaplamasını özetler; gerçek bir düşünce değildir.";
    groupKeys.forEach(k=>{
      const el=document.querySelector('[data-group="'+k+'"]');
      el.classList.toggle("selected",k===best.toLowerCase());
      $(""+k+"Activity").style.width=(output[k]*100)+"%";
      $(""+k+"Rate").textContent=rates[k].toFixed(1)+" Hz";
      $(""+k+"Spikes").textContent="Spike: "+neurons[k].reduce((s,n)=>s+n.spikes,0);
      const group=document.querySelector(".brain-output."+k+"-output");
      if(group) group.classList.toggle("active",k===best.toLowerCase());
    });
    drawNeuronDots();
  }
  function drawNeuronDots(){
    const host=$("brainNeurons");
    if(!host) return;
    const centers={eat:{x:448,y:57},play:{x:448,y:126},rest:{x:448,y:196},explore:{x:448,y:260}};
    let html="";
    groupKeys.forEach(k=>{
      const c=centers[k];
      neurons[k].forEach((n,i)=>{
        const x=c.x+(i%3)*12-10,y=c.y+Math.floor(i/3)*12-5;
        const firing=n.refractory>0 || n.v>.72;
        html+='<circle cx="'+x+'" cy="'+y+'" r="3.5" class="'+(firing?"firing":"")+'"></circle>';
      });
    });
    host.innerHTML=html;
  }

  function roundRect(x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function drawPlant(x,y){
    ctx.strokeStyle="#6fa78d";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y+18);ctx.lineTo(x,y-10);ctx.stroke();
    for(let i=0;i<5;i++){ctx.fillStyle=i%2?"#568c78":"#77ad8a";ctx.beginPath();ctx.ellipse(x+(i-2)*8,y-12-(i%2)*7,6,12,(i-2)*.35,0,Math.PI*2);ctx.fill();}
    roundRect(x-13,y+15,26,18,5,"#b47f65");
  }
  function drawHouse(){
    ctx.clearRect(0,0,1000,620);
    ctx.fillStyle="#d7d2c6";ctx.fillRect(0,0,1000,620);
    ctx.fillStyle="#d5c6aa";ctx.fillRect(20,20,465,580);
    ctx.fillStyle="#c2d0c4";ctx.fillRect(500,20,480,270);
    ctx.fillStyle="#c8c0d4";ctx.fillRect(500,310,480,290);
    ctx.strokeStyle="#f4eee4";ctx.lineWidth=10;ctx.strokeRect(20,20,960,580);
    ctx.strokeStyle="#938f85";ctx.lineWidth=7;
    ctx.beginPath();ctx.moveTo(492,20);ctx.lineTo(492,130);ctx.moveTo(492,205);ctx.lineTo(492,420);ctx.moveTo(492,495);ctx.lineTo(492,600);ctx.moveTo(500,300);ctx.lineTo(675,300);ctx.moveTo(755,300);ctx.lineTo(980,300);ctx.stroke();
    ctx.fillStyle="#a8b09b";ctx.font="bold 15px system-ui";ctx.fillText("SALON",42,52);
    ctx.fillStyle="#728e7d";ctx.fillText("MUTFAK",522,52);
    ctx.fillStyle="#8b7d9f";ctx.fillText("YATAK ODASI",522,342);
    // Living room
    roundRect(72,93,210,112,19,"#8c8178","#b7aa9a");
    roundRect(90,107,78,82,12,"#a99c8f");roundRect(181,107,82,82,12,"#a99c8f");
    roundRect(125,258,210,122,18,"#b6a28b");
    ctx.strokeStyle="#d1c0a8";ctx.lineWidth=3;ctx.strokeRect(142,275,176,88);
    roundRect(56,425,110,100,14,"#9aa38e");drawPlant(76,415);
    // kitchen
    roundRect(638,89,145,74,13,"#84998e","#e8eee4");
    roundRect(651,101,118,50,8,"#c0c8b7");
    roundRect(815,78,110,64,10,"#e1dbca","#a3ab9d");
    ctx.fillStyle="#7b8a7e";ctx.beginPath();ctx.arc(875,211,25,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#efbd70";ctx.beginPath();ctx.arc(875,211,17,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#8d9d9a";ctx.beginPath();ctx.arc(924,210,18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#e6e7dc";ctx.font="10px system-ui";ctx.fillText("MAMA",857,250);
    // bedroom
    roundRect(610,385,205,137,18,"#7d9d9b","#d4e8dc");
    roundRect(627,400,171,78,12,"#b7d0c9");
    roundRect(847,387,94,68,10,"#9c8eab");
    roundRect(857,396,74,48,7,"#d6c8df");
    drawPlant(935,520);
    // toy and scratch area
    ctx.fillStyle="#9d94d5";ctx.beginPath();ctx.arc(354,510,14,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#d9d2ff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(354,510);ctx.lineTo(374,488);ctx.stroke();
    ctx.fillStyle="#d8d2ef";ctx.beginPath();ctx.arc(374,488,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#667a74";ctx.font="10px system-ui";ctx.fillText("OYUNCAK",323,540);
    roundRect(290,75,75,18,6,"#b28b67");
    // shadows / room decor
    drawPlant(430,105);drawPlant(558,246);
    ctx.fillStyle="#9eaa9f";ctx.fillRect(760,20,3,30);ctx.fillRect(760,20,110,3);
    ctx.fillStyle="#ffffff55";ctx.beginPath();ctx.arc(818,22,25,0,Math.PI*2);ctx.fill();
    drawCat();
  }
  function drawCat(){
    const moving=!!cat.target;
    const t=performance.now()/1000;
    const bob=moving?Math.sin(cat.walk)*2.6:Math.sin(t*2.4)*1.3;
    const tail=Math.sin(t*4.3)*.22;
    ctx.save();ctx.translate(cat.x,cat.y+bob);
    // shadow
    ctx.fillStyle="#20302d55";ctx.beginPath();ctx.ellipse(2,20,28,13,0,0,Math.PI*2);ctx.fill();
    // tail
    ctx.strokeStyle="#b79578";ctx.lineWidth=10;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-15,7);ctx.bezierCurveTo(-37,-5,-40,-32,-23,-38+tail*14);ctx.stroke();
    // paws animate
    ctx.fillStyle="#d4b18c";
    const legSwing=moving?Math.sin(cat.walk)*4:0;
    [[-13,13],[-2,14],[10,14],[19,12]].forEach((p,i)=>{roundRect(p[0],p[1]+(i%2?legSwing:-legSwing),9,13,4,"#c5a381");});
    // body
    ctx.fillStyle="#d7b895";ctx.beginPath();ctx.ellipse(0,0,25,19,-.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#b38f70";ctx.beginPath();ctx.ellipse(7,1,11,14,-.35,0,Math.PI*2);ctx.fill();
    // head
    ctx.fillStyle="#e0c29e";ctx.beginPath();ctx.arc(16,-15,18,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(2,-25);ctx.lineTo(5,-46);ctx.lineTo(18,-31);ctx.fill();
    ctx.beginPath();ctx.moveTo(23,-31);ctx.lineTo(37,-45);ctx.lineTo(36,-21);ctx.fill();
    ctx.fillStyle="#bb8e8b";ctx.beginPath();ctx.moveTo(7,-30);ctx.lineTo(8,-39);ctx.lineTo(14,-31);ctx.fill();ctx.beginPath();ctx.moveTo(28,-31);ctx.lineTo(34,-38);ctx.lineTo(33,-28);ctx.fill();
    const blink=(Math.sin(t*1.7)>0.985);
    ctx.strokeStyle="#33483e";ctx.fillStyle="#33483e";ctx.lineWidth=2;
    if(blink){ctx.beginPath();ctx.moveTo(9,-16);ctx.lineTo(15,-16);ctx.moveTo(23,-16);ctx.lineTo(29,-16);ctx.stroke();}
    else {ctx.beginPath();ctx.ellipse(12,-17,2.5,4,0,0,Math.PI*2);ctx.ellipse(26,-17,2.5,4,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="#ae7776";ctx.beginPath();ctx.arc(19,-9,2.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#7b6455";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(19,-7);ctx.lineTo(19,-3);ctx.moveTo(19,-3);ctx.quadraticCurveTo(15,0,12,-3);ctx.moveTo(19,-3);ctx.quadraticCurveTo(23,0,27,-3);ctx.stroke();
    ctx.restore();
  }

  function render(){
    drawHouse();
    $("roomName").textContent=roomAt(cat.x,cat.y);
    $("positionText").textContent="x: "+Math.round(cat.x)+" · y: "+Math.round(cat.y);
    if(mode==="auto") $("modeHelp").textContent="Model otonom karar verir. Haritaya tıklayarak geçici bir hedef belirleyebilirsin.";
  }
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!paused){
      updateState(dt);
      if(cat.target) move(dt);
      // Manual tasks complete when the cat reaches the requested object
      if(!cat.target && manualTask){
        if(manualTask==="eat"){state.hunger=clamp(state.hunger-23);action="EAT";}
        if(manualTask==="play"){state.curiosity=clamp(state.curiosity-16);state.stress=clamp(state.stress-4);state.energy=clamp(state.energy-5);action="PLAY";}
        if(manualTask==="rest"){state.energy=clamp(state.energy+22);state.stress=clamp(state.stress-10);action="REST";}
        $("taskText").textContent="Görev tamamlandı · "+actionLabel(action);manualTask=null;
      }
      if(simTime-lastReport>.08){
        latest=neuralStep(.02);simTime+=.02;lastReport=simTime;
      }
      if(simTime-lastDecision<0.2 && mode==="manual"){/* keep manual action label */}
    }
    render();
    if(now%250<20){renderStats();renderDecision();}
    requestAnimationFrame(frame);
  }

  $("autoMode").addEventListener("click",()=>{mode="auto";$("autoMode").classList.add("active");$("manualMode").classList.remove("active");$("modeHelp").textContent="Kedi, modelin seçtiği davranışa göre evde dolaşır. Haritaya tıklayarak hedef de verebilirsin.";});
  $("manualMode").addEventListener("click",()=>{mode="manual";$("manualMode").classList.add("active");$("autoMode").classList.remove("active");$("modeHelp").textContent="Haritaya tıklayarak yön ver veya Mama, Oyun ve Dinlen düğmelerini kullan. Bu modda kedi otonom hedef seçmez.";manualTask=null;});
  $("feedBtn").addEventListener("click",()=>command("eat"));
  $("playBtn").addEventListener("click",()=>command("play"));
  $("restBtn").addEventListener("click",()=>command("rest"));
  $("petBtn").addEventListener("click",()=>command("pet"));
  $("pauseBtn").addEventListener("click",()=>{paused=!paused;$("pauseBtn").textContent=paused?"▶ Devam et":"Ⅱ Duraklat";$("runLabel").textContent=paused?"Simülasyon duraklatıldı":"Simülasyon çalışıyor";});
  $("resetBtn").addEventListener("click",()=>{state=initial();cat={x:290,y:340,target:null,speed:116,walk:0,blink:0,tail:0};mode="auto";paused=false;action="EXPLORE";manualTask=null;simTime=0;lastDecision=0;groupKeys.forEach(k=>{output[k]=0;rates[k]=0;spikes[k]=0;neurons[k].forEach(n=>{n.v=0;n.refractory=0;n.spikes=0;});});$("pauseBtn").textContent="Ⅱ Duraklat";$("runLabel").textContent="Simülasyon çalışıyor";$("autoMode").classList.add("active");$("manualMode").classList.remove("active");$("taskText").textContent="Serbest dolaşma";});
  canvas.addEventListener("pointerdown",(ev)=>{
    const r=canvas.getBoundingClientRect();
    const x=(ev.clientX-r.left)/r.width*1000,y=(ev.clientY-r.top)/r.height*620;
    mode="manual";$("manualMode").classList.add("active");$("autoMode").classList.remove("active");manualTask=null;
    $("modeHelp").textContent="Harita hedefi seçildi. Kediyi başka bir noktaya tıklayarak yönlendirebilirsin.";
    setGoal({x,y},"Harita hedefi");
  });
  window.addEventListener("keydown",(ev)=>{
    if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) return;
    const dirs={ArrowUp:[0,-35],w:[0,-35],W:[0,-35],ArrowDown:[0,35],s:[0,35],S:[0,35],ArrowLeft:[-35,0],a:[-35,0],A:[-35,0],ArrowRight:[35,0],d:[35,0],D:[35,0]};
    const delta=dirs[ev.key];if(!delta)return;
    ev.preventDefault();mode="manual";$("manualMode").classList.add("active");$("autoMode").classList.remove("active");manualTask=null;
    setGoal({x:cat.x+delta[0]*2,y:cat.y+delta[1]*2},"Manuel yönlendirme");
  });
  renderStats();renderDecision();requestAnimationFrame(frame);
})();