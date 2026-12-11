import { buildCatlasRegionMetrics, formatCatlasRegionMetrics } from "./cat-atlas-region-metrics.js";
import { summarizeCatlasSurfaceCoverage } from "./cat-atlas-coverage.js";
import { getCatlasLabelRows } from "../brain/original/catlas-label-atlas.js";
import { CATLAS_FUNCTIONAL_GROUPING } from "../brain/original/catlas-functional-grouping.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = id => document.getElementById(id);
const host = $("catAtlasViewport");
const status = $("catAtlasStatus");
const loadButton = $("loadCatAtlas");
const regionSelect = $("catAtlasRegion");
const softwareRegionSelect = $("catAtlasSoftwareRegion");
const detail = $("catAtlasDetails");
let renderer, scene, camera, controls, atlasMesh, baseColors = new Float32Array(), triangleLabels = [], labelRows = [], selectedLabel = "all";
let regionMetricsByVoxel = new Map();
let selectedVoxelValues = null;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function setStatus(message, tone = "info") {
  status.textContent = message;
  status.dataset.tone = tone;
}
function initScene() {
  if (renderer) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1722);
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 10000);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
  host.querySelector(".atlas-placeholder")?.remove();
  host.appendChild(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 5;
  controls.maxDistance = 1200;
  scene.add(new THREE.HemisphereLight(0xddeeff, 0x26313c, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(120, 180, 240);
  scene.add(key);
  const resize = () => {
    if (!renderer) return;
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  new ResizeObserver(resize).observe(host);
  renderer.domElement.addEventListener("click", selectFromPointer);
  const draw = () => {
    requestAnimationFrame(draw);
    controls.update();
    renderer.render(scene, camera);
  };
  draw();
}
function voxelReader(buffer, header) {
  const view = new DataView(buffer);
  const little = header.littleEndian !== false;
  const types = {
    2: (o) => view.getUint8(o),
    4: (o) => view.getInt16(o, little),
    8: (o) => view.getInt32(o, little),
    16: (o) => view.getFloat32(o, little),
    64: (o) => view.getFloat64(o, little),
    256: (o) => view.getInt8(o),
    512: (o) => view.getUint16(o, little),
    768: (o) => view.getUint32(o, little),
    1024: (o) => Number(view.getBigInt64(o, little)),
    1280: (o) => Number(view.getBigUint64(o, little))
  };
  const getter = types[header.datatypeCode];
  if (!getter) throw new Error("Desteklenmeyen NIfTI veri türü: " + header.datatypeCode);
  const bytes = header.numBitsPerVoxel / 8 || header.bitpix / 8;
  if (!bytes || buffer.byteLength < bytes) throw new Error("NIfTI voxel veri alanı geçersiz.");
  const slope = Number(header.scl_slope) || 1;
  const intercept = Number(header.scl_inter) || 0;
  return index => getter(index * bytes) * slope + intercept;
}
function labelColor(value) {
  const hue = (value * 0.61803398875) % 1;
  const c = new THREE.Color().setHSL(hue, 0.66, 0.59);
  return [c.r, c.g, c.b];
}
function getVoxelToThree(header) {
  const affine = header.affine;
  if (!Array.isArray(affine) || affine.length < 3 || affine.some(row => !row || row.length < 4)) {
    throw new Error("NIfTI başlığında geçerli qform/sform affine dönüşümü bulunamadı.");
  }
  const m = new THREE.Matrix4().set(
    affine[0][0], affine[0][1], affine[0][2], affine[0][3],
    affine[1][0], affine[1][1], affine[1][2], affine[1][3],
    affine[2][0], affine[2][1], affine[2][2], affine[2][3],
    0, 0, 0, 1
  );
  return (x, y, z) => {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(m);
    // NIfTI world coordinates are RAS-like; Three.js uses Y as its up axis.
    return [p.x, p.z, -p.y];
  };
}
function faceCorners(x, y, z, half, face) {
  const x0=x-half, x1=x+half, y0=y-half, y1=y+half, z0=z-half, z1=z+half;
  switch(face) {
    case 0: return [[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]];
    case 1: return [[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[x0,y0,z0]];
    case 2: return [[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]];
    case 3: return [[x0,y0,z1],[x0,y0,z0],[x1,y0,z0],[x1,y0,z1]];
    case 4: return [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    default:return [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]];
  }
}
function makeSurface(readVoxel, dims, transform) {
  const [nx,ny,nz] = dims;
  const total = nx*ny*nz;
  const stride = Math.max(1, Math.ceil(Math.cbrt(total/120000)));
  const positions=[], colors=[], triLabels=[], triangleColors=[];
  const dirs=[ [stride,0,0],[-stride,0,0],[0,stride,0],[0,-stride,0],[0,0,stride],[0,0,-stride] ];
  const half = stride/2;
  let sampled=0, faces=0;
  const voxelCounts = new Map();
  for (let i=0; i<total; i++) {
    const value=readVoxel(i);
    if (Number.isFinite(value) && value!==0) voxelCounts.set(value,(voxelCounts.get(value)||0)+1);
  }
  const idx=(x,y,z)=>x+nx*(y+ny*z);
  for(let z=0;z<nz;z+=stride) for(let y=0;y<ny;y+=stride) for(let x=0;x<nx;x+=stride) {
    const label=readVoxel(idx(x,y,z));
    if(!Number.isFinite(label)||label===0) continue;
    sampled++;
    const color=labelColor(label);
    for(let f=0;f<6;f++) {
      const [dx,dy,dz]=dirs[f], ax=x+dx, ay=y+dy, az=z+dz;
      const neighbour=(ax<0||ay<0||az<0||ax>=nx||ay>=ny||az>=nz) ? 0 : readVoxel(idx(ax,ay,az));
      if(neighbour===label) continue;
      const corners=faceCorners(x,y,z,half,f);
      const order=[0,1,2,0,2,3];
      for(const n of order) {
        const p=transform(corners[n][0],corners[n][1],corners[n][2]);
        positions.push(p[0],p[1],p[2]);
        colors.push(color[0],color[1],color[2]);
      }
      triLabels.push(label,label);
      triangleColors.push(color[0],color[1],color[2],color[0],color[1],color[2]);
      faces++;
    }
  }
  if(!positions.length) throw new Error("Atlas hacminde yüzey oluşturulabilecek etiket bulunamadı.");
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const center=geometry.boundingBox.getCenter(new THREE.Vector3());
  geometry.translate(-center.x,-center.y,-center.z);
  geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.72,metalness:0.02,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData.stride=stride;
  mesh.userData.sampledVoxels=sampled;
  mesh.userData.surfaceFaces=faces;
  return {mesh,triLabels,triangleColors,voxelCounts};
}
function populateSoftwareRegions() {
  if (!softwareRegionSelect) return;
  softwareRegionSelect.innerHTML = '<option value="all">Yazılım bölgesi seç</option>';
  for (const group of CATLAS_FUNCTIONAL_GROUPING.groups) {
    const option = document.createElement("option");
    option.value = group.softwareRegion;
    option.textContent = group.softwareRegion.replaceAll("_", " ") + " · " + group.parcels.length + " etiket";
    softwareRegionSelect.appendChild(option);
  }
}
function applySoftwareRegion(regionId) {
  const group = CATLAS_FUNCTIONAL_GROUPING.groups.find(item => item.softwareRegion === regionId);
  if (!group || !atlasMesh) return;
  selectedVoxelValues = new Set(group.parcels.map(parcel => String(parcel.voxelValue)));
  selectedLabel = "group:" + regionId;
  const attr = atlasMesh.geometry.getAttribute("color");
  for (let t=0; t<triangleLabels.length; t++) {
    const match = selectedVoxelValues.has(String(triangleLabels[t]));
    const factor = match ? 1 : 0.075;
    const colorStart=t*3, vertexStart=t*9;
    const r=baseColors[colorStart]*factor, g=baseColors[colorStart+1]*factor, b=baseColors[colorStart+2]*factor;
    for(let offset=0;offset<9;offset+=3) {
      attr.array[vertexStart+offset]=r;
      attr.array[vertexStart+offset+1]=g;
      attr.array[vertexStart+offset+2]=b;
    }
  }
  attr.needsUpdate=true;
  const names = group.parcels.map(parcel => parcel.label + " (" + parcel.hemisphere + ", voxel " + parcel.voxelValue + ")");
  detail.textContent = "DIGI-CAT yazılım grubu: " + regionId + " · " + names.join(", ") + ". Eşleştirme türü: kaba atlas etiket gruplaması; işlevsel doğrulama yapılmadı.";
  const metricsPanel=document.getElementById("catAtlasRegionMetrics");
  if(metricsPanel) metricsPanel.textContent="Birden fazla CATLAS etiketi seçildi. Johnson S1 ölçümleri yalnızca tekil etiket seçildiğinde gösterilir.";
}
function populateRegions(rows) {
  labelRows=rows||[];
  regionSelect.innerHTML='<option value="all">Bütün bölgeler</option>';
  const unique=new Map();
  labelRows.forEach(row=>unique.set(String(row.voxelValue),row));
  for(const row of unique.values()) {
    const option=document.createElement("option");
    option.value=String(row.voxelValue);
    option.textContent=row.label+" · "+(row.hemisphere==="B"?"iki taraf":row.hemisphere==="L"?"sol":"sağ")+" · "+row.voxelValue;
    regionSelect.appendChild(option);
  }
}
function applySelection(value) {
  selectedLabel=value;
  selectedVoxelValues = value === "all" ? null : new Set([value]);
  if (softwareRegionSelect) softwareRegionSelect.value = "all";
  if(!atlasMesh) return;
  const attr=atlasMesh.geometry.getAttribute("color");
  const triCount=triangleLabels.length;
  for(let t=0;t<triCount;t++) {
    const match=value==="all"||(selectedVoxelValues ? selectedVoxelValues.has(String(triangleLabels[t])) : String(triangleLabels[t])===value);
    const factor=match?1:0.075;
    const colorStart=t*3;
    const r=baseColors[colorStart]*factor;
    const g=baseColors[colorStart+1]*factor;
    const b=baseColors[colorStart+2]*factor;
    const vertexStart=t*9;
    for(let offset=0;offset<9;offset+=3) {
      attr.array[vertexStart+offset]=r;
      attr.array[vertexStart+offset+1]=g;
      attr.array[vertexStart+offset+2]=b;
    }
  }
  attr.needsUpdate=true;
  const row=labelRows.find(item=>String(item.voxelValue)===value);
  detail.textContent=row
    ? row.label+" · "+(row.hemisphere==="B"?"iki taraf":row.hemisphere==="L"?"sol yarımküre":"sağ yarımküre")+" · CATLAS voxel etiketi "+row.voxelValue
    : "Tüm etiketli bölgeler görünür. Bir yüzeye tıklayarak veya listeden seçim yaparak tek bölgeyi vurgula.";
  const metricsPanel=document.getElementById("catAtlasRegionMetrics");
  if(metricsPanel) metricsPanel.textContent=value==="all"
    ? "Bir bölge seçildiğinde Johnson S1 düğüm ölçümleri burada gösterilir."
    : formatCatlasRegionMetrics(regionMetricsByVoxel.get(Number(value)));
}
function selectFromPointer(event) {
  if(!atlasMesh||event.target!==renderer.domElement) return;
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const hit=raycaster.intersectObject(atlasMesh,false)[0];
  if(!hit||hit.faceIndex==null) return;
  const label=triangleLabels[Math.floor(hit.faceIndex/2)];
  if(label==null) return;
  regionSelect.value=String(label);
  applySelection(String(label));
}
async function loadAtlas() {
  loadButton.disabled=true;
  setStatus("Kaynak CATLAS NIfTI dosyası indiriliyor…");
  try {
    initScene();
    const nifti=await import("nifti-reader-js");
    const response=await fetch("https://raw.githubusercontent.com/CerebralSystemsLab/CATLAS/main/CATLAS.nii");
    if(!response.ok) throw new Error("CATLAS dosyası indirilemedi (HTTP "+response.status+").");
    let bytes=await response.arrayBuffer();
    if(nifti.isCompressed(bytes)) bytes=nifti.decompress(bytes);
    if(!nifti.isNIFTI(bytes)) throw new Error("İndirilen dosya geçerli NIfTI değil.");
    const header=nifti.readHeader(bytes);
    const dims=[header.dims[1],header.dims[2],header.dims[3]];
    if(dims.some(v=>!Number.isInteger(v)||v<1)) throw new Error("NIfTI boyutları geçersiz.");
    const image=nifti.readImage(header,bytes);
    const expected=dims[0]*dims[1]*dims[2];
    const bytesPerVoxel=(header.numBitsPerVoxel||header.bitpix)/8;
    if(image.byteLength<expected*bytesPerVoxel) throw new Error("Voxel verisi başlıktaki boyutlardan kısa.");
    const readVoxel=voxelReader(image,header);
    const transform=getVoxelToThree(header);
    setStatus("Etiket hacmi okunuyor ve anatomik koordinatlara dönüştürülüyor…");
    const built=makeSurface(readVoxel,dims,transform);
    if(atlasMesh) {
      scene.remove(atlasMesh);
      atlasMesh.geometry.dispose();
      atlasMesh.material.dispose();
    }
    atlasMesh=built.mesh;
    triangleLabels=built.triLabels;
    const coverage=summarizeCatlasSurfaceCoverage(built.voxelCounts, triangleLabels);
    baseColors=new Float32Array(built.triangleColors);
    scene.add(atlasMesh);
    const sphere=atlasMesh.geometry.boundingSphere;
    const radius=Math.max(20,sphere.radius);
    camera.position.set(radius*1.8,radius*1.25,radius*2.6);
    camera.near=Math.max(0.1,radius/1000);
    camera.far=radius*30;
    camera.updateProjectionMatrix();
    controls.target.set(0,0,0);
    controls.minDistance=radius*0.35;
    controls.maxDistance=radius*12;
    controls.update();
    populateRegions(getCatlasLabelRows());
    populateSoftwareRegions();
    try {
      const [crosswalkResponse, metricsResponse] = await Promise.all([
        fetch(new URL("./datasets/johnson-2020-s1-catlas-crosswalk.csv", import.meta.url)),
        fetch(new URL("./datasets/johnson-2020-supplementary-table-s1.csv", import.meta.url))
      ]);
      if(!crosswalkResponse.ok || !metricsResponse.ok) throw new Error("S1 veri dosyaları indirilemedi.");
      regionMetricsByVoxel = buildCatlasRegionMetrics(await crosswalkResponse.text(), await metricsResponse.text());
    } catch(metricsError) {
      console.warn("Johnson S1 bölge ölçümleri yüklenemedi:",metricsError);
      regionMetricsByVoxel = new Map();
      const metricsPanel=document.getElementById("catAtlasRegionMetrics");
      if(metricsPanel) metricsPanel.textContent="Johnson S1 ölçümleri şu anda yüklenemedi; 3D atlas kullanılabilir durumda.";
    }
    applySelection("all");
    const orient=typeof header.convertNiftiSFormToNEMA==="function"
      ? header.convertNiftiSFormToNEMA(header.affine)
      : "affine aktif";
    const q=header.qform_code||0, s=header.sform_code||0;
    setStatus("3D atlas hazır · "+dims.join(" × ")+" voxel · "+(image.byteLength/1048576).toFixed(1)+" MB veri", "success");
    detail.textContent="Yüzey üçgenleri: "+(triangleLabels.length*2).toLocaleString("tr-TR")+
      " · örneklenen voxel: "+built.mesh.userData.sampledVoxels.toLocaleString("tr-TR")+
      " · örnekleme aralığı: "+built.mesh.userData.stride+" voxel · yüzey etiketi kapsamı: "+coverage.surfaceLabelCount+"/"+coverage.volumeLabelCount+" · yüzeyde örneklenmeyen etiket: "+(coverage.missingLabels.length?coverage.missingLabels.join(", "):"yok")+" · yönelim: "+orient+
      " · qform: "+q+" / sform: "+s+". Fareyle döndür, tekerlekle yakınlaştır, yüzeye tıkla.";
    document.getElementById("catAtlasCaveat").textContent=
      "Bilimsel not: Yüzey, kaynak CATLAS etiket hacminden örneklenmiş voxel sınırlarıyla üretilmiştir; gerçek MRI tabanlı anatomik etiketlerdir ancak örnekleme aralığı "+built.mesh.userData.stride+" voxel olduğu için ince yapılar kaybolabilir. qform/sform affine dönüşümü kullanılır. Bu bir klinik/cerrahi model veya hücre düzeyinde beyin görüntüsü değildir.";
    loadButton.textContent="Atlası yeniden yükle";
  } catch(error) {
    console.error("CATLAS 3D atlas hatası:",error);
    setStatus("Yükleme başarısız: "+error.message,"error");
  } finally {
    loadButton.disabled=false;
  }
}
loadButton.addEventListener("click",loadAtlas);
regionSelect.addEventListener("change",()=>applySelection(regionSelect.value));
if (softwareRegionSelect) softwareRegionSelect.addEventListener("change",()=>{
  if (softwareRegionSelect.value === "all") applySelection("all");
  else applySoftwareRegion(softwareRegionSelect.value);
});
