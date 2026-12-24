/* Fastyle room v5 — three.js WebGL, one renderer, unlit gradient textures, no DOM 3D */
import * as THREE from 'three';

const $ = (s) => document.querySelector(s);
const canvas = document.getElementById('gl');
const sheetEl = document.getElementById('sheet');
const sheetBody = document.getElementById('sheetBody');
const hint = document.getElementById('hint');
const modal = document.getElementById('bodyModal');

const qs = new URLSearchParams(location.search);
const ar2 = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const egp = (n) => ar2(Number(n || 0).toLocaleString('en-US'));
const sizeLabel = (s) => ({ 'XL3': '3XL', 'XXXXL': '4XL' }[s]) || s;
const COLOR_HEX = { 'اسود': '#1B1B1B', 'ابيض': '#F2EFE8', 'زيتي': '#4C5A3A', 'بيج': '#D8C6A8', 'لبني': '#B9CBDD', 'رمادي': '#9A9A9A', 'كحلي': '#2A3550', 'بني': '#6B4A32', 'اخضر': '#3E6B45', 'احمر': '#A33B32', 'موف': '#7A5B7D', 'ازرق': '#2B4BFF' };
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const easeInOutCubic = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const findProduct = (id) => PRODUCTS.find((p) => String(p.id) === String(id));
let toastEl = null;
function say(m) {
  if (typeof window.toast === 'function') { window.toast(m); return; }
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
  toastEl.textContent = m; toastEl.classList.add('show');
  clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ---------- renderer with a real fallback ---------- */
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
} catch (e) { renderer = null; }
if (!renderer || !renderer.getContext()) {
  document.getElementById('fallback').hidden = false;
  canvas.style.display = 'none';
  document.querySelector('.hud').style.display = 'none';
  throw new Error('no webgl');
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120E0B);
scene.fog = new THREE.Fog(0x140F0A, 6, 26);

const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 90);
camera.rotation.order = 'YXZ';

/* ---------- room dimensions (metres) ---------- */
const RW = 1.85, RD = 14, RH = 3.2, BACK = -RD;
const EYE = 1.55;

function gradTex(stops, w = 4, h = 256, vertical = true) {
  const c = document.createElement('canvas');
  c.width = vertical ? w : 256; c.height = vertical ? h : 4;
  const x = c.getContext('2d');
  const g = vertical ? x.createLinearGradient(0, 0, 0, c.height) : x.createLinearGradient(0, 0, c.width, 0);
  stops.forEach((s) => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function radialTex(stops, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach((s) => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mat = (o) => new THREE.MeshBasicMaterial(o);

/* ---------- surfaces ---------- */
/* light is painted into the surface textures: no stacked full-screen glow planes */
const FLOOR_Z0 = 4, FLOOR_Z1 = BACK - 6;
function floorTex() {
  const W = 512, H = 1400;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#5E4530'); g.addColorStop(0.45, '#4C3725'); g.addColorStop(1, '#221810');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const vOf = (z) => (FLOOR_Z0 - z) / (FLOOR_Z0 - FLOOR_Z1);
  [[2.2, 0.20, 1.0], [BACK / 2 - 1.0, 0.14, 0.8], [BACK / 2 - 4.6, 0.10, 0.6]].forEach(([z, r, op]) => {
    const cy = vOf(z) * H, rr = r * H;
    const rg = x.createRadialGradient(W / 2, cy, 0, W / 2, cy, rr);
    rg.addColorStop(0, 'rgba(255,222,172,' + (0.62 * op) + ')');
    rg.addColorStop(0.45, 'rgba(255,206,150,' + (0.20 * op) + ')');
    rg.addColorStop(1, 'rgba(255,200,140,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RD + 6), mat({ map: floorTex() }));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, BACK / 2 + 1);
scene.add(floor);

function ceilTex() {
  const W = 512, H = 1400;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#2A1D12'; x.fillRect(0, 0, W, H);
  const vOf = (z) => (FLOOR_Z0 - z) / (FLOOR_Z0 - FLOOR_Z1);
  [[2.2, 0.155, 1.0], [BACK / 2 - 1.0, 0.115, 0.66], [BACK / 2 - 4.6, 0.085, 0.42]].forEach(([z, r, op]) => {
    const cy = vOf(z) * H, rr = r * H;
    const rg = x.createRadialGradient(W / 2, cy, 0, W / 2, cy, rr);
    rg.addColorStop(0, 'rgba(255,240,206,' + (0.90 * op) + ')');
    rg.addColorStop(0.22, 'rgba(255,222,172,' + (0.34 * op) + ')');
    rg.addColorStop(0.55, 'rgba(255,205,150,' + (0.07 * op) + ')');
    rg.addColorStop(1, 'rgba(255,200,140,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RD + 6), mat({ map: ceilTex() }));
ceil.rotation.x = Math.PI / 2; ceil.position.set(0, RH, BACK / 2 + 1);
scene.add(ceil);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RH), mat({
  map: gradTex([[0, '#2A1E14'], [0.35, '#6B5540'], [0.62, '#7A6249'], [1, '#3A2C1F']])
}));
backWall.position.set(0, RH / 2, BACK);
scene.add(backWall);

const wallL = new THREE.Mesh(new THREE.PlaneGeometry(RD + 6, RH), mat({
  map: gradTex([[0, '#221710'], [0.30, '#4E3B28'], [0.55, '#6E5640'], [0.82, '#3E2E1F'], [1, '#1C130C']])
}));
wallL.rotation.y = Math.PI / 2; wallL.position.set(-RW, RH / 2, BACK / 2 + 1);
scene.add(wallL);

const wallR = new THREE.Mesh(new THREE.PlaneGeometry(RD + 6, RH), mat({
  map: gradTex([[0, '#1E140E'], [0.30, '#453425'], [0.55, '#5E4834'], [0.82, '#342619'], [1, '#180F09']])
}));
wallR.rotation.y = -Math.PI / 2; wallR.position.set(RW, RH / 2, BACK / 2 + 1);
scene.add(wallR);

function rugTex() {
  const W = 128, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#4A1A24'; x.fillRect(0, 0, W, H);
  // fine weave
  for (let i = 0; i < 2600; i++) {
    const px = Math.random() * W, py = Math.random() * H;
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,210,180,.05)' : 'rgba(0,0,0,.10)';
    x.fillRect(px, py, 1.4, 1.4);
  }
  // border stripes along both long edges
  [0.055, 0.085, 0.915, 0.945].forEach((u, i) => {
    x.fillStyle = i % 2 ? 'rgba(214,176,120,.22)' : 'rgba(240,214,170,.34)';
    x.fillRect(W * u, 0, Math.max(1, W * 0.012), H);
  });
  // light falloff down the corridor
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,206,150,.26)');
  g.addColorStop(0.35, 'rgba(255,200,140,.09)');
  g.addColorStop(1, 'rgba(0,0,0,.40)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.32, RD + 0.1), mat({ map: rugTex() }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, BACK / 2 + 0.06);
scene.add(rug);

/* one small additive core where the nearest fitting hangs, so it still reads as a bulb */
const glowMat = (map, op) => new THREE.MeshBasicMaterial({
  map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: op
});
const lampCore = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), glowMat(radialTex([[0, 'rgba(255,246,224,1)'], [0.4, 'rgba(255,226,178,0.40)'], [1, 'rgba(255,226,178,0)']], 256), 1));
lampCore.rotation.x = Math.PI / 2; lampCore.position.set(0, RH - 0.05, 2.2);
scene.add(lampCore);

/* curtain + door on the back wall */
function curtainTex() {
  const W = 256, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#5A2231'; x.fillRect(0, 0, W, H);
  const n = 14, pw = W / n;
  for (let i = 0; i < n; i++) {
    const px = i * pw;
    const g = x.createLinearGradient(px, 0, px + pw, 0);
    g.addColorStop(0, 'rgba(0,0,0,.36)');
    g.addColorStop(0.42, 'rgba(255,196,176,.22)');
    g.addColorStop(0.68, 'rgba(255,180,160,.07)');
    g.addColorStop(1, 'rgba(0,0,0,.32)');
    x.fillStyle = g; x.fillRect(px, 0, pw, H);
  }
  let v = x.createLinearGradient(0, 0, 0, H * 0.2);
  v.addColorStop(0, 'rgba(0,0,0,.58)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = v; x.fillRect(0, 0, W, H * 0.2);
  v = x.createLinearGradient(0, H * 0.8, 0, H);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.48)');
  x.fillStyle = v; x.fillRect(0, H * 0.8, W, H * 0.2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), mat({ map: curtainTex() }));
curtain.position.set(-1.35, 1.35, BACK + 0.02);
scene.add(curtain);

function doorTex() {
  const W = 192, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#D6C9AF'); g.addColorStop(0.55, '#C8B99C'); g.addColorStop(1, '#A4937A');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const panel = (py, ph) => {
    x.fillStyle = 'rgba(0,0,0,.055)';
    x.fillRect(W * 0.16, py, W * 0.68, ph);
    x.strokeStyle = 'rgba(120,102,74,.55)'; x.lineWidth = 2;
    x.strokeRect(W * 0.16, py, W * 0.68, ph);
    x.strokeStyle = 'rgba(255,252,240,.55)'; x.lineWidth = 1.4;
    x.strokeRect(W * 0.16 + 3, py + 3, W * 0.68 - 6, ph - 6);
  };
  panel(H * 0.07, H * 0.32);
  panel(H * 0.46, H * 0.36);
  // handle
  x.fillStyle = '#4A3A26';
  x.beginPath(); x.arc(W * 0.84, H * 0.50, 6, 0, Math.PI * 2); x.fill();
  x.fillRect(W * 0.82, H * 0.50, 5, H * 0.055);
  // floor shadow at the bottom
  const sb = x.createLinearGradient(0, H * 0.9, 0, H);
  sb.addColorStop(0, 'rgba(0,0,0,0)'); sb.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = sb; x.fillRect(0, H * 0.9, W, H * 0.1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.35), mat({ map: doorTex() }));
door.position.set(1.25, 1.18, BACK + 0.02);
scene.add(door);

/* ---------- mirror ---------- */
const MIRROR_W = 1.12, MIRROR_H = 2.28;
const mirrorCanvas = document.createElement('canvas');
mirrorCanvas.width = 240; mirrorCanvas.height = 488;
const mirrorTex = new THREE.CanvasTexture(mirrorCanvas);
mirrorTex.colorSpace = THREE.SRGBColorSpace;
/* the mirror shows a real render of the room, baked once from the mirrored eye */
const RT_W = 240, RT_H = 488;
const rt = new THREE.WebGLRenderTarget(RT_W, RT_H);
rt.texture.colorSpace = THREE.SRGBColorSpace;
const reflCam = new THREE.PerspectiveCamera(28, MIRROR_W / MIRROR_H, 0.05, 70);
const mirrorCtx = mirrorCanvas.getContext('2d');
const baseCanvas = document.createElement('canvas');
baseCanvas.width = mirrorCanvas.width; baseCanvas.height = mirrorCanvas.height;
const baseCtx = baseCanvas.getContext('2d');
let bakeTimer = 0, baked = false;

function bakeMirrorBase() {
  const eyeZ = 1.6 - WALK_MAX;
  const mz = mirror.position.z;
  const dist = Math.abs(eyeZ - mz);
  // the eye reflected through the glass: same height, behind the wall, looking 180° back
  // up the corridor the visitor walked in from, with the same downward pitch
  reflCam.position.set(0, EYE, 2 * mz - eyeZ);
  reflCam.up.set(0, 1, 0);
  reflCam.lookAt(0, EYE + Math.sin(PITCH) * 10, (2 * mz - eyeZ) + Math.cos(PITCH) * 10);
  reflCam.fov = (2 * Math.atan((MIRROR_H / 2) / dist)) * 180 / Math.PI;
  reflCam.updateProjectionMatrix();
  const hidden = [mirror, mirrorFrame];
  const wasV = hidden.map((m) => m.visible);
  hidden.forEach((m) => { m.visible = false; });
  const wasItem = items.map((it) => it.mesh.visible);
  items.forEach((it, i) => { it.mesh.visible = it.hook < 0; });
  renderer.setRenderTarget(rt);
  renderer.render(scene, reflCam);
  renderer.setRenderTarget(null);
  hidden.forEach((m, i) => { m.visible = wasV[i]; });
  items.forEach((it, i) => { it.mesh.visible = wasItem[i]; });
  const buf = new Uint8Array(RT_W * RT_H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, RT_W, RT_H, buf);
  const img = baseCtx.createImageData(RT_W, RT_H);
  for (let y = 0; y < RT_H; y++) {
    const src = (RT_H - 1 - y) * RT_W * 4, dst = y * RT_W * 4;
    img.data.set(buf.subarray(src, src + RT_W * 4), dst);
  }
  baseCtx.putImageData(img, 0, 0);
  baked = true;
}

/* bake once, then every repaint is a cheap canvas composite */
function ensureBaked() {
  if (baked) return true;
  try { bakeMirrorBase(); return true; } catch (e) { return false; }
}

function scheduleBake() {
  clearTimeout(bakeTimer);
  bakeTimer = setTimeout(() => { try { paintMirror(); } catch (e) { } }, 240);
}

function paintMirror() {
  const x = mirrorCtx;
  const W = mirrorCanvas.width, H = mirrorCanvas.height;
  x.clearRect(0, 0, W, H);
  if (ensureBaked()) {
    x.drawImage(baseCanvas, 0, 0);
  } else {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2A2015'); g.addColorStop(0.5, '#5C4832'); g.addColorStop(1, '#221A11');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }

  // a cold tint over the reflection: glass is not a hole
  x.fillStyle = 'rgba(176,198,190,.035)'; x.fillRect(0, 0, W, H);
  // a touch of warm haze so the reflection reads as glass, not a hole
  const hz = x.createLinearGradient(0, 0, 0, H);
  hz.addColorStop(0, 'rgba(255,226,186,.09)');
  hz.addColorStop(0.55, 'rgba(255,214,166,.05)');
  hz.addColorStop(1, 'rgba(255,206,150,.02)');
  x.fillStyle = hz; x.fillRect(0, 0, W, H);

  // the visitor, standing in the corridor: projected so the reflection stays in scale
  const eyeZ = 1.6 - WALK_MAX;
  reflCam.updateMatrixWorld(true);
  const bodyH = body ? body.h / 100 : 1.75;
  const vFeet = new THREE.Vector3(0, 0, eyeZ).project(reflCam);
  const vHead = new THREE.Vector3(0, bodyH, eyeZ).project(reflCam);
  const yFeet = (1 - (vFeet.y * 0.5 + 0.5)) * H;
  const yHead = (1 - (vHead.y * 0.5 + 0.5)) * H;
  const hh = Math.max(60, yFeet - yHead);
  const cx = (vFeet.x * 0.5 + 0.5) * W, base = yFeet, top = yHead;
  const SIL = 'rgba(34,26,19,.97)';
  x.fillStyle = SIL; x.strokeStyle = SIL; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.ellipse(cx, top + hh * 0.062, hh * 0.040, hh * 0.052, 0, 0, Math.PI * 2); x.fill();
  x.fillRect(cx - hh * 0.017, top + hh * 0.100, hh * 0.034, hh * 0.034);
  x.beginPath();
  x.moveTo(cx - hh * 0.112, top + hh * 0.150);
  x.quadraticCurveTo(cx, top + hh * 0.124, cx + hh * 0.112, top + hh * 0.150);
  x.lineTo(cx + hh * 0.082, top + hh * 0.410);
  x.lineTo(cx - hh * 0.082, top + hh * 0.410);
  x.closePath(); x.fill();
  x.lineWidth = hh * 0.042;
  x.beginPath(); x.moveTo(cx - hh * 0.104, top + hh * 0.168); x.lineTo(cx - hh * 0.132, top + hh * 0.400); x.stroke();
  x.beginPath(); x.moveTo(cx + hh * 0.104, top + hh * 0.168); x.lineTo(cx + hh * 0.132, top + hh * 0.400); x.stroke();
  x.lineWidth = hh * 0.050;
  x.beginPath(); x.moveTo(cx - hh * 0.040, top + hh * 0.400); x.lineTo(cx - hh * 0.052, base); x.stroke();
  x.beginPath(); x.moveTo(cx + hh * 0.040, top + hh * 0.400); x.lineTo(cx + hh * 0.052, base); x.stroke();
  // rim light down the left side of the figure
  x.strokeStyle = 'rgba(255,232,196,.30)'; x.lineWidth = Math.max(1.2, hh * 0.008);
  x.beginPath(); x.moveTo(cx - hh * 0.10, top + hh * 0.17); x.lineTo(cx - hh * 0.128, top + hh * 0.40); x.stroke();
  x.beginPath(); x.moveTo(cx - hh * 0.040, top + hh * 0.40); x.lineTo(cx - hh * 0.052, base); x.stroke();
  const cs = x.createRadialGradient(cx, base, 0, cx, base, hh * 0.24);
  cs.addColorStop(0, 'rgba(0,0,0,.40)'); cs.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = cs; x.beginPath(); x.ellipse(cx, base, hh * 0.24, hh * 0.05, 0, 0, Math.PI * 2); x.fill();

  // glass: a faint sheen and a soft edge vignette, no haze
  let sg = x.createLinearGradient(0, 0, W, H);
  sg.addColorStop(0.02, 'rgba(236,246,242,.20)');
  sg.addColorStop(0.28, 'rgba(232,244,240,.03)');
  sg.addColorStop(0.55, 'rgba(232,244,240,0)');
  x.fillStyle = sg; x.fillRect(0, 0, W, H);
  sg = x.createLinearGradient(W, H * 0.30, W * 0.10, H);
  sg.addColorStop(0, 'rgba(232,244,240,.07)'); sg.addColorStop(1, 'rgba(232,244,240,0)');
  x.fillStyle = sg; x.fillRect(0, 0, W, H);
  const vg = x.createRadialGradient(W * 0.5, H * 0.5, H * 0.30, W * 0.5, H * 0.5, H * 0.74);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,6,4,.26)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);

  mirrorTex.needsUpdate = true;
}
const MIRROR_Y = 0.14 + MIRROR_H / 2;
const mirror = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W, MIRROR_H), mat({ map: mirrorTex, fog: false }));
mirror.position.set(0, MIRROR_Y, BACK + 0.03);
scene.add(mirror);

/* a real wooden frame with a bevel, so the glass reads as a surface on the wall */
function frameTex() {
  const W = 160, H = 320;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#6B5233'); g.addColorStop(0.18, '#553F26'); g.addColorStop(0.6, '#463320');
  g.addColorStop(1, '#2E2114');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 300; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,222,180,.05)' : 'rgba(0,0,0,.09)';
    x.fillRect(Math.random() * W, Math.random() * H, 1.2, 6 + Math.random() * 18);
  }
  const ix = W * (0.10 / (MIRROR_W + 0.20)), iy = H * (0.10 / (MIRROR_H + 0.20));
  x.strokeStyle = 'rgba(255,226,182,.34)'; x.lineWidth = 3;
  x.strokeRect(ix - 1.5, iy - 1.5, W - 2 * ix + 3, H - 2 * iy + 3);
  x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 2.5;
  x.strokeRect(ix + 2.5, iy + 2.5, W - 2 * ix - 5, H - 2 * iy - 5);
  x.strokeStyle = 'rgba(255,226,182,.10)'; x.lineWidth = 2;
  x.strokeRect(1, 1, W - 2, H - 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const mirrorFrame = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W + 0.20, MIRROR_H + 0.20), mat({ map: frameTex(), fog: false }));
mirrorFrame.position.set(0, MIRROR_Y, BACK + 0.018);
scene.add(mirrorFrame);

/* soft shadow the frame throws on the wall */
function softBoxTex() {
  const W = 128, H = 128;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, H / 2, H * 0.16, W / 2, H / 2, H * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.62, 'rgba(0,0,0,.30)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const mirrorShadow = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W + 1.0, MIRROR_H + 1.0), mat({ map: softBoxTex(), transparent: true, depthWrite: false, fog: false, opacity: 0.6 }));
mirrorShadow.position.set(0, MIRROR_Y, BACK + 0.006);
scene.add(mirrorShadow);

/* contact shadow on the floor at the foot of the mirror */
const mirrorFloor = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W + 0.9, 0.9), mat({ map: softBoxTex(), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
mirrorFloor.rotation.x = -Math.PI / 2;
mirrorFloor.position.set(0, 0.016, BACK + 0.42);
scene.add(mirrorFloor);
const ROD_Y = 0.14 + MIRROR_H * 0.64;
const RACK_Z = BACK + 0.36;
const rod = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.034, 0.034), mat({ color: 0x8A6C42, fog: false }));
rod.position.set(0, ROD_Y, RACK_Z);
scene.add(rod);
[-0.62, 0.62].forEach((rx) => {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.046, ROD_Y, 0.046), mat({ color: 0x6B5334, fog: false }));
  post.position.set(rx, ROD_Y / 2, RACK_Z);
  scene.add(post);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.062), mat({ color: 0x4E3B22, fog: false }));
  cap.position.set(rx, ROD_Y, RACK_Z);
  scene.add(cap);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.028, 0.30), mat({ color: 0x4E3B22, fog: false }));
  foot.position.set(rx, 0.014, RACK_Z);
  scene.add(foot);
});

/* ---------- rails ---------- */
const railZ0 = -2.4, railZ1 = -11.0, railX = 1.34, railY = 1.9;
[-1, 1].forEach((side) => {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, Math.abs(railZ1 - railZ0)), mat({ color: 0xC9A862 }));
  bar.position.set(side * railX, railY, (railZ0 + railZ1) / 2);
  scene.add(bar);
  [railZ0, railZ1].forEach((z) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, railY, 0.05), mat({ color: 0x9A7C4A }));
    post.position.set(side * railX, railY / 2, z);
    scene.add(post);
  });
});

/* ---------- garments ---------- */
const loader = new THREE.TextureLoader();
const IMG_CACHE = {};
function imgEl(src) { if (!IMG_CACHE[src]) { const im = new Image(); im.src = src; IMG_CACHE[src] = im; } return IMG_CACHE[src]; }
const railLeft = ['3135', '2988', '3138', '2884', '3057', '2998'];
const railRight = ['3051', '3050', '3033', '2997', '3040', '3003'];
const items = [];
const hung = [];

const DEPTHS = [0.00, 0.55, 0.22, 0.90, 0.45, 1.10];
const WIDTHS = [0.57, 0.50, 0.60, 0.52, 0.62, 0.48];
const shadowTex = radialTex([[0, 'rgba(0,0,0,0.55)'], [0.5, 'rgba(0,0,0,0.20)'], [1, 'rgba(0,0,0,0)']], 256);

function hangerTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 140;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 140);
  x.strokeStyle = '#D8B76A'; x.lineWidth = 11; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.arc(128, 34, 17, Math.PI * 0.85, Math.PI * 2.15); x.stroke();
  x.beginPath();
  x.moveTo(128, 52); x.lineTo(28, 108); x.lineTo(228, 108); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(30, 112); x.lineTo(226, 112); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const HANGER_TEX = hangerTex();

function priceTex(p) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 104;
  const x = c.getContext('2d');
  const W = c.width, H = c.height, r = 22;
  x.fillStyle = '#F6EFE0';
  x.beginPath();
  x.moveTo(r, 0); x.lineTo(W - r, 0); x.quadraticCurveTo(W, 0, W, r);
  x.lineTo(W, H - r); x.quadraticCurveTo(W, H, W - r, H);
  x.lineTo(r, H); x.quadraticCurveTo(0, H, 0, H - r);
  x.lineTo(0, r); x.quadraticCurveTo(0, 0, r, 0);
  x.closePath(); x.fill();
  x.fillStyle = '#2A211A';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 50px system-ui, -apple-system, sans-serif';
  x.fillText(egp(p.price), W * 0.42, H * 0.54);
  x.font = 'bold 24px system-ui, -apple-system, sans-serif';
  x.fillStyle = '#6B5A46';
  x.fillText('ج.م', W * 0.855, H * 0.57);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addGarment(id, side, i) {
  const p = findProduct(id); if (!p) return;
  const a = AR[id] || [1, 1];
  const w = WIDTHS[i % WIDTHS.length];
  const h = clamp(w * a[1] / a[0], w * 0.6, w * 1.4);
  const src = IMG[id];
  imgEl(src);
  const tex = loader.load(src, () => { try { scheduleBake(); } catch (e) { } });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide }));
  const z = railZ0 - (i * 1.44 + DEPTHS[i % DEPTHS.length]);
  m.position.set(side * railX, railY - h / 2 - 0.02, z);
  m.rotation.y = side * -0.42;
  scene.add(m);

  // hanger
  const hg = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.142), mat({ map: HANGER_TEX, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false }));
  hg.position.set(m.position.x, railY - 0.005 - 0.071, z + 0.02);
  hg.rotation.y = side * -0.42;
  scene.add(hg);

  // price tag hanging off the garment
  const tw = 0.20, th = tw * 104 / 256;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), mat({ map: priceTex(p), transparent: true, side: THREE.DoubleSide, fog: false }));
  tag.position.set(side * (railX - 0.27), railY - 0.13, z + 0.05);
  tag.rotation.y = side * -0.42;
  scene.add(tag);

  // soft shadow on the floor under it
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false, opacity: 0.38 }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(side * railX * 0.94, 0.024, z + 0.12);
  sh.scale.set(w * 1.25, 0.62, 1);
  scene.add(sh);

  items.push({ id, p, mesh: m, w, h, tex, side, z, hx: m.position.x, hy: m.position.y, hz: z, s: 1, hook: -1, fl: null, tag, shadow: sh, hanger: hg });
}

function buildItems() {
  railLeft.forEach((id, i) => addGarment(id, -1, i));
  railRight.forEach((id, i) => addGarment(id, 1, i));
}
buildItems();

/* hooks in front of the mirror */
function hookPos(k) {
  const y = ROD_Y - 0.03;
  if (k === 0) return { x: 0, y, z: RACK_Z + 0.06, s: 1 };
  return { x: k === 1 ? -0.45 : 0.45, y, z: RACK_Z + 0.10, s: 0.36 };
}
function flyTo(it, k, delay) {
  const hp = hookPos(k);
  const fit = Math.min((MIRROR_H * 0.38) / it.h, (MIRROR_W * 0.52) / it.w) * hp.s;
  it.hook = k;
  if (it.tag) it.tag.visible = false;
  if (it.hanger) it.hanger.visible = false;
  if (it.shadow) it.shadow.visible = false;
  it.fl = { fx: it.mesh.position.x, fy: it.mesh.position.y, fz: it.mesh.position.z, fs: it.s,
            tx: hp.x, ty: hp.y + 0.05 - (it.h * fit) / 2, tz: hp.z, ts: fit, ry0: it.mesh.rotation.y, t: -(delay || 0), dur: 470 };
  if (hung.indexOf(it) < 0) hung.push(it);
  paintMirror();
}
function backToRail(it) {
  it.hook = -1;
  if (it.tag) it.tag.visible = true;
  if (it.hanger) it.hanger.visible = true;
  if (it.shadow) it.shadow.visible = true;
  it.fl = { fx: it.mesh.position.x, fy: it.mesh.position.y, fz: it.mesh.position.z, fs: it.s,
            tx: it.hx, ty: it.hy, tz: it.hz, ts: 1, ry0: it.mesh.rotation.y, t: 0, dur: 420 };
  const i = hung.indexOf(it); if (i >= 0) hung.splice(i, 1);
  paintMirror();
}
function stepFlights(dt) {
  for (const it of items) {
    const f = it.fl; if (!f) continue;
    f.t += dt; if (f.t < 0) continue;
    let p = f.t / f.dur; if (p > 1) p = 1;
    const e = easeInOutCubic(p), arc = Math.sin(Math.PI * e);
    it.mesh.position.set(
      f.fx + (f.tx - f.fx) * e,
      f.fy + (f.ty - f.fy) * e + arc * 0.35,
      f.fz + (f.tz - f.fz) * e + arc * 0.35
    );
    it.s = f.fs + (f.ts - f.fs) * e;
    it.mesh.scale.setScalar(it.s);
    it.mesh.rotation.y = f.ry0 * (1 - e);
    if (p >= 1) {
      it.mesh.position.set(f.tx, f.ty, f.tz); it.s = f.ts; it.mesh.scale.setScalar(f.ts);
      it.mesh.rotation.y = it.hook >= 0 ? 0 : it.side * -0.42;
      if (it.shadow) { it.shadow.position.set(it.mesh.position.x * 0.94, 0.024, it.mesh.position.z + 0.12); }
      it.fl = null;
    }
  }
}

/* ---------- camera: one axis only, driven by scroll ---------- */
const WALK_MAX = 13.12;
const PITCH = -0.135;
const cam = { walk: 0 };
const tgt = { walk: 0 };
let dragging = false, dragMoved = 0, lastY = 0, lastX = 0, downItem = null;

const walkPerPx = () => WALK_MAX / (window.innerHeight * 1.15);

function stepCam(dt) {
  cam.walk += (tgt.walk - cam.walk) * (1 - Math.exp(-dt / 0.13));
  if (Math.abs(tgt.walk - cam.walk) < 0.0004) cam.walk = tgt.walk;
  camera.position.set(0, EYE, 1.6 - cam.walk);
  camera.rotation.y = 0;
  camera.rotation.x = PITCH;
}

/* ---------- input: drag or wheel = walk, tap = pick ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickAt(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.x = ((cx - r.left) / r.width) * 2 - 1;
  ndc.y = -((cy - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(items.map((i) => i.mesh), false);
  if (!hits.length) return null;
  const m = hits[0].object;
  return items.find((i) => i.mesh === m) || null;
}
canvas.addEventListener('pointerdown', (e) => {
  dragging = true; dragMoved = 0; lastY = e.clientY; lastX = e.clientX;
  downItem = pickAt(e.clientX, e.clientY);
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dy = e.clientY - lastY, dx = e.clientX - lastX;
  lastY = e.clientY; lastX = e.clientX;
  dragMoved += Math.abs(dy) + Math.abs(dx);
  if (dragMoved > 6) { tgt.walk = clamp(tgt.walk + dy * walkPerPx(), 0, WALK_MAX); hideHint(); }
});
function endDrag() {
  if (!dragging) return;
  dragging = false;
  if (dragMoved < 10 && downItem) pick(downItem.id);
  downItem = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  tgt.walk = clamp(tgt.walk + e.deltaY * walkPerPx() * 1.15, 0, WALK_MAX);
  hideHint();
}, { passive: false });
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') { tgt.walk = clamp(tgt.walk + 1.6, 0, WALK_MAX); hideHint(); }
  if (e.key === 'ArrowUp' || e.key === 'PageUp') { tgt.walk = clamp(tgt.walk - 1.6, 0, WALK_MAX); hideHint(); }
  if (e.key === 'Escape') closeSheet();
});

/* ---------- picking + sheet ---------- */
let body = null, look = [], fitted = null, pendingPick = null;
const byId = (id) => items.find((i) => String(i.id) === String(id));
function firstAvailableSize(p, c) {
  const s = p.sizes.filter((sz) => !(typeof comboOut === 'function' && comboOut(p, c, sz)));
  return s[0] || p.sizes[0];
}
function suggest(p) {
  const pool = PRODUCTS.filter((x) => String(x.id) !== String(p.id));
  return pool.filter((x) => x.category !== p.category).concat(pool.filter((x) => x.category === p.category));
}
function pick(id) {
  if (!body) { askBody(); pendingPick = id; return; }
  const p = findProduct(id); if (!p) return;
  if (fitted === id) { openSheet(); return; }
  look.forEach((r) => { const it = byId(r.id); if (it) backToRail(it); });
  look = [{ id, size: firstAvailableSize(p, p.colors[0]), color: p.colors[0], main: true }];
  fitted = id;
  const it0 = byId(id); if (it0) flyTo(it0, 0, 0);
  suggest(p).slice(0, 2).forEach((sp, i) => {
    look.push({ id: sp.id, size: firstAvailableSize(sp, sp.colors[0]), color: sp.colors[0], main: false, suggested: true });
    const it = byId(sp.id); if (it) flyTo(it, i + 1, 90 + i * 110);
  });
  openSheet(); hideHint();
}
function openSheet() {
  sheetBody.innerHTML = '';
  if (!look.length) { closeSheet(); return; }
  look.forEach((r, idx) => {
    const p = findProduct(r.id);
    const row = document.createElement('div'); row.className = 'row';
    row.innerHTML = '<div class="ph"><img src="' + (IMG[p.id] || p.image) + '" alt=""></div>' +
      '<div class="meta"><div class="nm">' + p.name + (idx === 0 ? '' : (r.suggested ? ' · اقتراح المراية' : '')) + '</div>' +
      '<div class="pr">' + egp(p.price) + ' ج.م</div><div class="opts"></div></div>' +
      '<button class="rm" aria-label="شيل">×</button>';
    const opts = row.querySelector('.opts');
    p.sizes.forEach((sz) => {
      const b = document.createElement('button'); b.className = 'opt' + (sz === r.size ? ' on' : '');
      b.textContent = sizeLabel(sz);
      b.disabled = (typeof comboOut === 'function') ? !!comboOut(p, r.color, sz) : false;
      b.onclick = () => { r.size = sz; openSheet(); };
      opts.appendChild(b);
    });
    p.colors.forEach((c) => {
      const b = document.createElement('button'); b.className = 'sw' + (c === r.color ? ' on' : '');
      b.title = c; b.style.background = COLOR_HEX[c] || '#9A9A9A';
      b.onclick = () => { r.color = c; if (comboOut(p, c, r.size)) r.size = firstAvailableSize(p, c); openSheet(); };
      opts.appendChild(b);
    });
    row.querySelector('.rm').onclick = () => removeRow(idx);
    sheetBody.appendChild(row);
  });
  const mainP = findProduct(look[0].id);
  const extra = suggest(mainP).filter((sp) => !look.some((r) => String(r.id) === String(sp.id))).slice(0, 2);
  if (extra.length && look.length < 3) {
    const box = document.createElement('div'); box.className = 'sug';
    box.innerHTML = '<div class="lbl">المراية بتقول كمّل بـ</div>';
    extra.forEach((sp) => {
      const it = document.createElement('div'); it.className = 'it';
      it.innerHTML = '<div class="ph"><img src="' + (IMG[sp.id] || sp.image) + '" alt=""></div><div class="nm">' + sp.name + '</div>' +
        '<div class="pr">' + egp(sp.price) + '</div><button>علّقها</button>';
      it.querySelector('button').onclick = () => {
        if (look.length >= 3) { say('المراية شايلة ٣ قطع بالكتير'); return; }
        look.push({ id: sp.id, size: firstAvailableSize(sp, sp.colors[0]), color: sp.colors[0], main: false, suggested: true });
        const itm = byId(sp.id); if (itm) flyTo(itm, look.length - 1, 0);
        openSheet();
      };
      box.appendChild(it);
    });
    sheetBody.appendChild(box);
  }
  const total = look.reduce((s, r) => s + findProduct(r.id).price, 0);
  const tot = document.createElement('div'); tot.className = 'total';
  tot.innerHTML = '<span>الإجمالي + شحن ٨٠ ج.م</span><b>' + egp(total + STORE.shipping) + ' ج.م</b>';
  sheetBody.appendChild(tot);
  const acts = document.createElement('div'); acts.className = 'acts';
  acts.innerHTML = '<button class="btn main" id="addAll">ضيفهم للسلة</button><a class="btn ghost" href="cart.html">روح للسلة</a>';
  sheetBody.appendChild(acts);
  const note = document.createElement('div'); note.className = 'note';
  note.textContent = 'القطع اللي معلّقة قصاد المراية هي اللي هتتضاف. تقدر تشيل أي واحدة من ×.';
  sheetBody.appendChild(note);
  acts.querySelector('#addAll').onclick = () => {
    look.forEach((r) => {
      const p = findProduct(r.id);
      addToCart({ id: p.id, name: p.name, price: p.price, size: r.size, color: r.color, image: p.image, qty: 1 });
    });
    look.forEach((r) => { const it = byId(r.id); if (it) backToRail(it); });
    look = []; fitted = null; closeSheet(); say('اتضاف للسلة ✓');
  };
  sheetEl.classList.add('on');
}
function closeSheet() { sheetEl.classList.remove('on'); }
function removeRow(idx) {
  const r = look[idx];
  const it = byId(r.id); if (it) backToRail(it);
  look.splice(idx, 1);
  if (idx === 0) { fitted = look[0] ? look[0].id : null; if (look[0]) { const i2 = byId(look[0].id); if (i2) flyTo(i2, 0, 0); } }
  else look.forEach((x, i) => { const i3 = byId(x.id); if (i3) flyTo(i3, i, 0); });
  openSheet();
}
document.getElementById('closeSheet').onclick = closeSheet;

/* ---------- body modal ---------- */
try { const raw = localStorage.getItem('fastyle_body_v1'); if (raw) { const b = JSON.parse(raw); if (b && b.h && b.w) body = b; } } catch (e) { }
if (qs.get('h') && qs.get('w')) body = { h: parseInt(qs.get('h'), 10), w: parseInt(qs.get('w'), 10) };
function askBody() {
  modal.hidden = false;
  document.getElementById('bh').value = body ? body.h : 175;
  document.getElementById('bw').value = body ? body.w : 75;
}
document.getElementById('saveBody').onclick = () => {
  const h = parseInt(document.getElementById('bh').value, 10), w = parseInt(document.getElementById('bw').value, 10);
  if (!h || h < 140 || h > 210 || !w || w < 40 || w > 160) { say('اكتب طول ووزن صح'); return; }
  body = { h, w };
  try { localStorage.setItem('fastyle_body_v1', JSON.stringify(body)); } catch (e) { }
  modal.hidden = true; baked = false; paintMirror();
  if (pendingPick) { const id = pendingPick; pendingPick = null; pick(id); }
};
document.getElementById('skipBody').onclick = () => { modal.hidden = true; pendingPick = null; };
let hintT = setTimeout(hideHint, 8000);
function hideHint() { if (hint) hint.style.opacity = 0; clearTimeout(hintT); }

/* ---------- resize + loop ---------- */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w >= h ? 54 : 68;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
paintMirror();

if (qs.get('walk')) { cam.walk = tgt.walk = parseFloat(qs.get('walk')); }
if (qs.get('open')) { const pid = qs.get('open'); setTimeout(() => pick(pid), 60); }

/* ---------- progress rail ---------- */
const srailEl = document.getElementById('srail');
const sfillEl = document.getElementById('sfill');
const sdotEl = document.getElementById('sdot');
const slabEl = document.getElementById('slab');
let railPct = -1;
function paintRail() {
  const p = clamp(cam.walk / WALK_MAX, 0, 1);
  const pct = Math.round(p * 100);
  if (pct === railPct) return;
  railPct = pct;
  if (sfillEl) sfillEl.style.height = pct + '%';
  if (sdotEl) sdotEl.style.top = pct + '%';
  if (slabEl) slabEl.textContent = ar2(pct) + '٪';
  if (srailEl) srailEl.classList.toggle('done', p > 0.97);
}

let last = 0;
function loop(ms) {
  if (!last) last = ms;
  const dt = Math.min(64, ms - last); last = ms;
  stepCam(dt); stepFlights(dt); paintRail();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function screenOf() {
  const r = canvas.getBoundingClientRect();
  const out = [];
  for (const it of items) {
    const c = it.mesh.position.clone().project(camera);
    if (c.z > 1) continue;
    const top = it.mesh.position.clone(); top.y += (it.h * it.s) / 2;
    const bot = it.mesh.position.clone(); bot.y -= (it.h * it.s) / 2;
    const pt = top.project(camera), pb = bot.project(camera);
    const hpx = Math.abs((pb.y - pt.y) * 0.5 * r.height);
    out.push({
      id: it.id, hook: it.hook,
      x: (c.x * 0.5 + 0.5) * r.width + r.left,
      y: (-c.y * 0.5 + 0.5) * r.height + r.top,
      w: hpx * (it.w / it.h), h: hpx
    });
  }
  return out;
}
window.__v6 = { cam, tgt, items, look: () => look, pick, pickAt, scene, renderer, camera, screen: screenOf, state: () => ({ walk: cam.walk, tgt: tgt.walk }) };
window.__v5 = window.__v6;
