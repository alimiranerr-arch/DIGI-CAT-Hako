import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = id => document.getElementById(id);
const canvasHost = $("catAtlasViewport");
const status = $("catAtlasStatus");
const loadButton = $("loadCatAtlas");
const regionSelect = $("catAtlasRegion");
const detail = $("catAtlasDetails");
let renderer, scene, camera, controls, points, pointLabels = [], baseColors = [], labelRows = [];

function setStatus(message, tone = "info") {
  status.textContent = message;
  status.dataset.tone = tone;
}
function initScene() {
  if (renderer) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1722);
  camera = new THREE.PerspectiveCamera(45, 1, 0.01, 10000);
  camera.position.set(0, 0, 260);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight);
  canvasHost.appendChild(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  const grid = new THREE.GridHelper(180, 18, 0x345064, 0x203646);
  grid.position.y = -75;
  scene.add(grid);
  const axes = new THREE.AxesHelper(70);
  scene.add(axes);
  const resize = () => {
    if (!renderer) return;
    const w = Math.max(1, canvasHost.clientWidth);
    const h = Math.max(1, canvasHost.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  new ResizeObserver(resize).observe(canvasHost);
  const draw = () => {
    requestAnimationFrame(draw);
    controls.update();
    renderer.render(scene, camera);
  };
  draw();
}
function typedVoxels(buffer, header) {
  const types = {
    2: Uint8Array, 4: Int16Array, 8: Int32Array, 16: Float32Array,
    64: Float64Array, 256: Int8Array, 512: Uint16Array, 768: Uint32Array
  };
  const Type = types[header.datatypeCode];
  if (!Type) throw new Error("Desteklenmeyen NIfTI veri türü: " + header.datatypeCode);
  if (buffer.byteLength % Type.BYTES_PER_ELEMENT) throw new Error("Voxel verisi hizalanmamış.");
  return new Type(buffer);
}
function colorForLabel(value) {
  const hue = (value * 0.61803398875) % 1;
  const color = new THREE.Color().setHSL(hue, 0.68, 0.62);
  return [color.r, color.g, color.b];
}
function buildPointCloud(values, dims, pixDims) {
  const [nx, ny, nz] = dims;
  const total = nx * ny * nz;
  const stride = Math.max(1, Math.ceil(Math.cbrt(total / 135000)));
  const positions = [], colors = [], ids = [];
  let nonZero = 0;
  for (let z = 0; z < nz; z += stride) {
    for (let y = 0; y < ny; y += stride) {
      let offset = nx * (y + ny * z);
      for (let x = 0; x < nx; x += stride) {
        const label = Number(values[offset + x]);
        if (!Number.isFinite(label) || label === 0) continue;
        nonZero++;
        positions.push(
          (x - (nx - 1) / 2) * pixDims[0],
          (y - (ny - 1) / 2) * pixDims[1],
          (z - (nz - 1) / 2) * pixDims[2]
        );
        const color = colorForLabel(label);
        colors.push(...color);
        ids.push(label);
      }
    }
  }
  if (!positions.length) throw new Error("Atlas hacminde sıfır dışı etiket bulunamadı.");
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: Math.max(0.8, Math.min(...pixDims) * 0.9),
    vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.96
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.userData.voxelStride = stride;
  cloud.userData.totalNonZeroSampled = nonZero;
  cloud.userData.labelIds = ids;
  return cloud;
}
function populateRegions(rows) {
  labelRows = rows;
  const seen = new Map();
  rows.forEach(row => {
    const key = String(row.voxelValue);
    seen.set(key, row);
  });
  regionSelect.innerHTML = '<option value="all">Bütün etiketler</option>';
  [...seen.values()].forEach(row => {
    const option = document.createElement("option");
    option.value = String(row.voxelValue);
    option.textContent = row.label + " · " + row.hemisphere + " · voxel " + row.voxelValue;
    regionSelect.appendChild(option);
  });
}
function focusLabel(value) {
  if (!points) return;
  const attr = points.geometry.getAttribute("color");
  const ids = points.userData.labelIds;
  for (let i = 0; i < ids.length; i++) {
    const match = value === "all" || ids[i] === Number(value);
    const original = baseColors[i];
    const factor = match ? 1 : 0.075;
    attr.setXYZ(i, original[0] * factor, original[1] * factor, original[2] * factor);
  }
  attr.needsUpdate = true;
  const row = labelRows.find(item => String(item.voxelValue) === value);
  detail.textContent = row
    ? row.label + " · " + row.hemisphere + " yarımküre · kaynak voxel etiketi " + row.voxelValue
    : "Tüm etiketler gösteriliyor. Renkler etiket değerlerine göre ayrılmıştır.";
}
async function loadAtlas() {
  loadButton.disabled = true;
  setStatus("CATLAS NIfTI dosyası indiriliyor…");
  try {
    initScene();
    const nifti = await import("nifti-reader-js");
    const response = await fetch("https://raw.githubusercontent.com/CerebralSystemsLab/CATLAS/main/CATLAS.nii");
    if (!response.ok) throw new Error("CATLAS dosyası indirilemedi (HTTP " + response.status + ").");
    let bytes = await response.arrayBuffer();
    if (nifti.isCompressed(bytes)) bytes = nifti.decompress(bytes);
    if (!nifti.isNIFTI(bytes)) throw new Error("İndirilen dosya geçerli bir NIfTI hacmi değil.");
    const header = nifti.readHeader(bytes);
    const image = nifti.readImage(header, bytes);
    const dims = [header.dims[1], header.dims[2], header.dims[3]];
    if (dims.some(value => !Number.isInteger(value) || value < 1)) throw new Error("NIfTI boyutları geçersiz.");
    const voxels = typedVoxels(image, header);
    const expected = dims[0] * dims[1] * dims[2];
    if (voxels.length < expected) throw new Error("Voxel verisi başlıktaki boyutlardan daha kısa.");
    const pixDims = [1, 2, 3].map(i => Math.abs(Number(header.pixDims[i])) || 1);
    const cloud = buildPointCloud(voxels, dims, pixDims);
    if (points) {
      scene.remove(points);
      points.geometry.dispose();
      points.material.dispose();
    }
    points = cloud;
    scene.add(points);
    baseColors = Array.from({ length: cloud.userData.labelIds.length }, (_, i) => {
      const c = new THREE.Color().setHSL((cloud.userData.labelIds[i] * 0.61803398875) % 1, 0.68, 0.62);
      return [c.r, c.g, c.b];
    });
    const maxDim = Math.max(...dims.map((value, i) => value * pixDims[i]));
    camera.position.set(maxDim * 0.85, maxDim * 0.65, maxDim * 1.15);
    camera.near = Math.max(0.01, maxDim / 10000);
    camera.far = maxDim * 20;
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.update();
    populateRegions(window.DIGICAT?.brain?.snapshot?.().catlasLabels?.rows || []);
    const mib = (image.byteLength / (1024 * 1024)).toFixed(1);
    setStatus("Atlas yüklendi · " + dims.join(" × ") + " voxel · " + mib + " MB görüntü verisi", "success");
    detail.textContent = "Örneklenmiş etiket noktaları: " + cloud.userData.totalNonZeroSampled.toLocaleString("tr-TR") +
      " · örnekleme adımı: " + cloud.userData.voxelStride + " voxel. Döndürmek için sürükle, yakınlaşmak için tekerleği kullan.";
    loadButton.textContent = "Atlas yeniden yüklendi";
  } catch (error) {
    console.error("CATLAS yükleme hatası:", error);
    setStatus("Yükleme başarısız: " + error.message, "error");
  } finally {
    loadButton.disabled = false;
  }
}
loadButton.addEventListener("click", loadAtlas);
regionSelect.addEventListener("change", () => focusLabel(regionSelect.value));
