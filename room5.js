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
const RW = 2.6, RD = 14, RH = 3.2, BACK = -RD;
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
  x.fillStyle = '#59202C'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,206,150,.34)'); g.addColorStop(0.45, 'rgba(255,200,140,.10)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.5, RD * 0.66), mat({ map: rugTex() }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, BACK / 2 + 1.2);
scene.add(rug);

/* one small additive core where the nearest fitting hangs, so it still reads as a bulb */
const glowMat = (map, op) => new THREE.MeshBasicMaterial({
  map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: op
});
const lampCore = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), glowMat(radialTex([[0, 'rgba(255,246,224,1)'], [0.4, 'rgba(255,226,178,0.40)'], [1, 'rgba(255,226,178,0)']], 256), 1));
lampCore.rotation.x = Math.PI / 2; lampCore.position.set(0, RH - 0.05, 2.2);
scene.add(lampCore);

/* curtain + door on the back wall */
const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), mat({
  map: gradTex([[0, '#6C2E3E'], [0.35, '#8A3F52'], [0.6, '#6C2E3E'], [1, '#4E2030']], 64, 8, false)
}));
curtain.position.set(-1.35, 1.35, BACK + 0.02);
scene.add(curtain);

const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.35), mat({
  map: gradTex([[0, '#F0E6D2'], [1, '#CFC0A4']])
}));
door.position.set(1.25, 1.18, BACK + 0.02);
scene.add(door);

/* ---------- mirror ---------- */
const MIRROR_W = 1.5, MIRROR_H = 2.4;
const mirrorCanvas = document.createElement('canvas');
mirrorCanvas.width = 256; mirrorCanvas.height = 404;
const mirrorTex = new THREE.CanvasTexture(mirrorCanvas);
mirrorTex.colorSpace = THREE.SRGBColorSpace;
function paintMirror() {
  const x = mirrorCanvas.getContext('2d');
  const W = mirrorCanvas.width, H = mirrorCanvas.height;
  const vx = W * 0.5, vy = H * 0.43;

  // glass base (light, cool)
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#E2EAE4'); bg.addColorStop(0.5, '#D2DDD7'); bg.addColorStop(1, '#BECAC4');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);

  // ceiling
  let g = x.createLinearGradient(0, 0, 0, vy);
  g.addColorStop(0, '#4A3826'); g.addColorStop(0.6, '#7A6148'); g.addColorStop(1, '#9C8264');
  x.fillStyle = g; x.fillRect(0, 0, W, vy);

  // floor
  g = x.createLinearGradient(0, vy, 0, H);
  g.addColorStop(0, '#A9885F'); g.addColorStop(0.35, '#9A7A54'); g.addColorStop(1, '#5C452E');
  x.fillStyle = g; x.fillRect(0, vy, W, H - vy);

  // side walls converging on the vanishing point
  ['L', 'R'].forEach((side) => {
    const sx = side === 'L' ? 0 : W;
    const wg = x.createLinearGradient(sx, 0, vx, 0);
    wg.addColorStop(0, side === 'L' ? '#3A2C1F' : '#332619');
    wg.addColorStop(1, '#6B5540');
    x.fillStyle = wg;
    x.beginPath();
    x.moveTo(sx, 0); x.lineTo(vx, vy); x.lineTo(vx, H); x.lineTo(sx, H);
    x.closePath(); x.fill();
  });

  // rug receding to the vanishing point
  x.fillStyle = '#6B2233';
  x.beginPath();
  x.moveTo(W * 0.16, H); x.lineTo(vx - 2, vy + 6); x.lineTo(vx + 2, vy + 6); x.lineTo(W * 0.84, H);
  x.closePath(); x.fill();
  const rugG = x.createLinearGradient(0, vy, 0, H);
  rugG.addColorStop(0, 'rgba(0,0,0,.45)'); rugG.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = rugG;
  x.beginPath();
  x.moveTo(W * 0.16, H); x.lineTo(vx - 2, vy + 6); x.lineTo(vx + 2, vy + 6); x.lineTo(W * 0.84, H);
  x.closePath(); x.fill();

  // rails + garments reflected, receding on both sides
  ['L', 'R'].forEach((side) => {
    const sx = side === 'L' ? 0 : W;
    const dir = side === 'L' ? 1 : -1;
    x.strokeStyle = 'rgba(201,168,98,.55)'; x.lineWidth = Math.max(1, W * 0.006);
    x.beginPath(); x.moveTo(sx + dir * W * 0.02, vy + H * 0.10); x.lineTo(vx - dir * W * 0.03, vy + H * 0.012); x.stroke();
    for (let k = 0; k < 6; k++) {
      const t = k / 5.4;
      const px = sx + dir * (W * 0.03 + (vx - sx - dir * W * 0.03) * t);
      const py = vy + H * 0.10 - (H * 0.088) * t;
      const sc = (1 - t) * 0.92 + 0.08;
      const it = (side === 'L' ? railLeft : railRight)[k];
      const im = IMG[it] && IMG_CACHE[it];
      if (im && im.complete && im.naturalWidth) {
        const hh = H * 0.20 * sc, ww = hh * (im.naturalWidth / im.naturalHeight);
        x.save(); x.globalAlpha = 0.78;
        x.drawImage(im, px - ww / 2, py, ww, hh);
        x.restore();
      }
    }
  });

  // lamp glow near the far end
  const rg = x.createRadialGradient(vx, vy - H * 0.06, 0, vx, vy - H * 0.06, W * 0.55);
  rg.addColorStop(0, 'rgba(255,232,190,.62)'); rg.addColorStop(0.5, 'rgba(255,220,170,.18)'); rg.addColorStop(1, 'rgba(255,220,170,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);

  // the visitor, standing in the corridor
  const hh = H * (body ? (0.52 + (body.h - 165) * 0.005) : 0.55);
  const bw = W * 0.085 * (body ? (0.58 + (body.w / Math.pow(body.h / 100, 2) - 19) * 0.05) : 1);
  const fx = W * 0.5, fb = H * 0.985;
  const top = fb - hh;
  x.fillStyle = 'rgba(26,20,15,.72)';
  // head
  x.beginPath(); x.ellipse(fx, top + hh * 0.075, bw * 0.62, bw * 0.78, 0, 0, Math.PI * 2); x.fill();
  // neck + shoulders + torso
  x.beginPath();
  x.moveTo(fx - bw * 0.22, top + hh * 0.14);
  x.lineTo(fx + bw * 0.22, top + hh * 0.14);
  x.lineTo(fx + bw * 0.55, top + hh * 0.20);
  x.quadraticCurveTo(fx + bw * 1.35, top + hh * 0.26, fx + bw * 1.25, top + hh * 0.50);
  x.lineTo(fx + bw * 0.95, top + hh * 0.62);
  x.lineTo(fx + bw * 0.80, fb);
  x.lineTo(fx + bw * 0.10, fb);
  x.lineTo(fx + bw * 0.05, top + hh * 0.64);
  x.lineTo(fx - bw * 0.05, top + hh * 0.64);
  x.lineTo(fx - bw * 0.10, fb);
  x.lineTo(fx - bw * 0.80, fb);
  x.lineTo(fx - bw * 0.95, top + hh * 0.62);
  x.lineTo(fx - bw * 1.25, top + hh * 0.50);
  x.quadraticCurveTo(fx - bw * 1.35, top + hh * 0.26, fx - bw * 0.55, top + hh * 0.20);
  x.closePath(); x.fill();
  // soft contact shadow on the floor
  const cs = x.createRadialGradient(fx, fb, 0, fx, fb, bw * 2.2);
  cs.addColorStop(0, 'rgba(0,0,0,.30)'); cs.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = cs; x.beginPath(); x.ellipse(fx, fb, bw * 2.2, bw * 0.5, 0, 0, Math.PI * 2); x.fill();

  // sheen
  const sg = x.createLinearGradient(0, 0, W, H);
  sg.addColorStop(0.05, 'rgba(255,255,255,.34)'); sg.addColorStop(0.34, 'rgba(255,255,255,.05)'); sg.addColorStop(0.6, 'rgba(255,255,255,0)');
  x.fillStyle = sg; x.fillRect(0, 0, W, H);
  const sg2 = x.createLinearGradient(W, H * 0.4, W * 0.2, H);
  sg2.addColorStop(0, 'rgba(255,255,255,.12)'); sg2.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = sg2; x.fillRect(0, 0, W, H);

  mirrorTex.needsUpdate = true;
}
const mirror = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W, MIRROR_H), mat({ map: mirrorTex, fog: false }));
mirror.position.set(0, 0.3 + MIRROR_H / 2, BACK + 0.03);
scene.add(mirror);
const mirrorFrame = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W + 0.14, MIRROR_H + 0.14), mat({ color: 0x4A3A26, fog: false }));
mirrorFrame.position.set(0, 0.3 + MIRROR_H / 2, BACK + 0.015);
scene.add(mirrorFrame);

/* ---------- rails ---------- */
const railZ0 = -1.5, railZ1 = -10.2, railX = 1.55, railY = 1.9;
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
const WIDTHS = [0.66, 0.58, 0.70, 0.60, 0.72, 0.56];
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
  const tex = loader.load(src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide }));
  const z = railZ0 - (i * 1.5 + DEPTHS[i % DEPTHS.length]);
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
  if (k === 0) return { x: 0, y: 0.3 + MIRROR_H * 0.80, z: BACK + 0.55, s: 1 };
  return { x: k === 1 ? -MIRROR_W * 0.80 : MIRROR_W * 0.80, y: 0.3 + MIRROR_H * 0.55, z: BACK + 0.75, s: 0.5 };
}
function flyTo(it, k, delay) {
  const hp = hookPos(k);
  const fit = Math.min((MIRROR_H * 0.62) / it.h, (MIRROR_W * 0.82) / it.w) * hp.s;
  it.hook = k;
  if (it.tag) it.tag.visible = false;
  if (it.hanger) it.hanger.visible = false;
  if (it.shadow) it.shadow.visible = false;
  it.fl = { fx: it.mesh.position.x, fy: it.mesh.position.y, fz: it.mesh.position.z, fs: it.s,
            tx: hp.x, ty: hp.y - (it.h * fit) / 2, tz: hp.z, ts: fit, ry0: it.mesh.rotation.y, t: -(delay || 0), dur: 470 };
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

/* ---------- camera ---------- */
const cam = { yaw: 0, pitch: 0, walk: 0 };
const tgt = { yaw: 0, pitch: 0, walk: 0 };
const spin = { yaw: 0, pitch: 0 };
const YAW_LIM = window.innerWidth < 760 ? 0.22 : 0.38, PITCH_LIM = 0.15, WALK_MAX = 11;
let dragging = false, dragMoved = 0, lx = 0, ly = 0, lastT = 0, velYaw = 0, velPitch = 0, downItem = null;

function stepCam(dt) {
  if (!dragging && (spin.yaw || spin.pitch)) {
    tgt.yaw = clamp(tgt.yaw + spin.yaw * dt, -YAW_LIM, YAW_LIM);
    tgt.pitch = clamp(tgt.pitch + spin.pitch * dt, -PITCH_LIM, PITCH_LIM);
    const dec = Math.exp(-dt / 190);
    spin.yaw *= dec; spin.pitch *= dec;
    if (Math.abs(spin.yaw) < 0.0001) spin.yaw = 0;
    if (Math.abs(spin.pitch) < 0.0001) spin.pitch = 0;
  }
  cam.yaw += (tgt.yaw - cam.yaw) * (1 - Math.exp(-dt / 0.05));
  cam.pitch += (tgt.pitch - cam.pitch) * (1 - Math.exp(-dt / 0.05));
  cam.walk += (tgt.walk - cam.walk) * (1 - Math.exp(-dt / 0.09));
  camera.position.set(0, EYE, 1.6 - cam.walk);
  camera.rotation.y = cam.yaw;
  camera.rotation.x = cam.pitch - 0.085;
}

/* ---------- input ---------- */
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
  dragging = true; dragMoved = 0; lx = e.clientX; ly = e.clientY;
  lastT = performance.now(); velYaw = 0; velPitch = 0; spin.yaw = 0; spin.pitch = 0;
  downItem = pickAt(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  const t = performance.now(), dts = Math.max(8, t - lastT); lastT = t;
  const dY = dx * 0.006, dP = dy * 0.0022;
  tgt.yaw = clamp(tgt.yaw + dY, -YAW_LIM, YAW_LIM);
  tgt.pitch = clamp(tgt.pitch + dP, -PITCH_LIM, PITCH_LIM);
  velYaw = velYaw * 0.7 + (dY / dts) * 0.3;
  velPitch = velPitch * 0.7 + (dP / dts) * 0.3;
  hideHint();
});
function endDrag() {
  if (!dragging) return;
  dragging = false;
  spin.yaw = clamp(velYaw, -0.0022, 0.0022);
  spin.pitch = clamp(velPitch, -0.0008, 0.0008);
  if (Math.abs(spin.yaw) < 0.0002) spin.yaw = 0;
  if (Math.abs(spin.pitch) < 0.0001) spin.pitch = 0;
  if (dragMoved < 10 && downItem) pick(downItem.id);
  downItem = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  tgt.walk = clamp(tgt.walk + e.deltaY * 0.004, 0, WALK_MAX);
  hideHint();
}, { passive: false });
document.getElementById('fwd').onclick = () => { tgt.walk = clamp(tgt.walk + 2.2, 0, WALK_MAX); hideHint(); };
document.getElementById('back').onclick = () => { tgt.walk = clamp(tgt.walk - 2.2, 0, WALK_MAX); hideHint(); };
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp') tgt.walk = clamp(tgt.walk + 1.6, 0, WALK_MAX);
  if (e.key === 'ArrowDown') tgt.walk = clamp(tgt.walk - 1.6, 0, WALK_MAX);
  if (e.key === 'ArrowLeft') tgt.yaw = clamp(tgt.yaw - 0.05, -YAW_LIM, YAW_LIM);
  if (e.key === 'ArrowRight') tgt.yaw = clamp(tgt.yaw + 0.05, -YAW_LIM, YAW_LIM);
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
  modal.hidden = true; paintMirror();
  if (pendingPick) { const id = pendingPick; pendingPick = null; pick(id); }
};
document.getElementById('skipBody').onclick = () => { modal.hidden = true; pendingPick = null; };
let hintT = setTimeout(hideHint, 14000);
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
if (qs.get('yaw')) { cam.yaw = tgt.yaw = parseFloat(qs.get('yaw')); }
if (qs.get('open')) { const pid = qs.get('open'); setTimeout(() => pick(pid), 60); }

let last = 0;
function loop(ms) {
  if (!last) last = ms;
  const dt = Math.min(64, ms - last); last = ms;
  stepCam(dt); stepFlights(dt);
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
window.__v5 = { cam, tgt, items, look: () => look, pick, pickAt, scene, renderer, camera, screen: screenOf, state: () => ({ walk: cam.walk, yaw: cam.yaw }) };
