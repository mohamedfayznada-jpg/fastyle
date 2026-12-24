/* Fastyle room v4 — single canvas renderer (2D context), one rAF, no DOM 3D layers */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  var cvs = document.getElementById('room');
  var ctx = cvs.getContext('2d', { alpha: false, desynchronized: true });
  var sheetEl = document.getElementById('sheet');
  var sheetBody = document.getElementById('sheetBody');
  var hint = document.getElementById('hint');
  var modal = document.getElementById('bodyModal');
  var toastEl = null;

  /* ---------- أدوات ---------- */
  function ar2(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function egp(n) { return ar2(Number(n || 0).toLocaleString('en-US')); }
  function sizeLabel(s) { return ({ 'XL3': '3XL', 'XXXXL': '4XL' })[s] || s; }
  var COLOR_HEX = { 'اسود': '#1B1B1B', 'ابيض': '#F2EFE8', 'زيتي': '#4C5A3A', 'بيج': '#D8C6A8', 'لبني': '#B9CBDD', 'رمادي': '#9A9A9A', 'كحلي': '#2A3550', 'بني': '#6B4A32', 'اخضر': '#3E6B45', 'احمر': '#A33B32', 'موف': '#7A5B7D', 'ازرق': '#2B4BFF' };
  function findProduct(id) { for (var i = 0; i < PRODUCTS.length; i++) if (String(PRODUCTS[i].id) === String(id)) return PRODUCTS[i]; return null; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function easeInOutCubic(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function toast(m) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = m; toastEl.classList.add('show');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------- صور القطع ---------- */
  var TEX = {}, ready = 0, total = 0;
  Object.keys(IMG).forEach(function (id) {
    total++;
    var im = new Image();
    im.onload = function () { ready++; };
    im.onerror = function () { ready++; };
    im.src = IMG[id];
    TEX[id] = im;
  });

  /* ---------- تخطيط ---------- */
  var W = 0, H = 0, DPR = 1, CX = 0, CY = 0, FOC = 700;
  var L = {};
  var cam = { yaw: 0, pitch: 0, walk: 0 };
  var tgt = { yaw: 0, pitch: 0, walk: 0 };
  var spin = { yaw: 0, pitch: 0 };
  var EYE = 560, YAW_LIM = 20, PITCH_LIM = 8;

  function layout() {
    var m = window.innerWidth <= 760;
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    CX = W / 2; CY = H * 0.46;
    FOC = H * (m ? 0.56 : 1.0);
    L = m
      ? { w: 1000, H: 900, backZ: -1600, railX: 270, firstZ: -700, gap: -190, gw: 140, railY: 430, mirrorW: 340, mirrorH: 560, walkMax: 1100, m: true }
      : { w: 2000, H: 1150, backZ: -2400, railX: 560, firstZ: -900, gap: -230, gw: 215, railY: 520, mirrorW: 460, mirrorH: 700, walkMax: 1700, m: false };
    EYE = m ? 520 : 600;
    CY = H * (m ? 0.44 : 0.46);
    draw(); // redraw immediately so a resize never leaves a stale frame
  }

  /* ---------- إسقاط ---------- */
  function proj(x, y, z) {
    var dx = x, dy = y - EYE, dz = z + cam.walk;
    var cy = Math.cos(cam.yaw * Math.PI / 180), sy = Math.sin(cam.yaw * Math.PI / 180);
    var rx = dx * cy - dz * sy;
    var rz = dx * sy + dz * cy;
    var cp = Math.cos(cam.pitch * Math.PI / 180), sp = Math.sin(cam.pitch * Math.PI / 180);
    var ry = dy * cp - rz * sp;
    var rz2 = dy * sp + rz * cp;
    var d = -rz2;
    if (d < 40) return null;
    var s = FOC / d;
    return { x: CX + rx * s, y: CY - ry * s, s: s, d: d };
  }
  function poly(pts, fill, stroke) {
    var out = [], any = false;
    for (var i = 0; i < pts.length; i++) {
      var p = proj(pts[i][0], pts[i][1], pts[i][2]);
      if (!p) return;
      out.push(p); any = true;
    }
    if (!any) return;
    ctx.beginPath();
    ctx.moveTo(out[0].x, out[0].y);
    for (var j = 1; j < out.length; j++) ctx.lineTo(out[j].x, out[j].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  /* ---------- عناصر الأوضة ---------- */
  var railLeft = ['3135', '2988', '3138', '2884', '3057', '2998'];
  var railRight = ['3051', '3050', '3033', '2997', '3040', '3003'];
  var items = [];     // {id,p,x,y,z,ry,s,gh,gw,hook,fl}
  var look = [];      // [{id,size,color,main,suggested}]
  var fitted = null;
  var body = null;

  function build() {
    items = [];
    function add(id, side, i) {
      var p = findProduct(id); if (!p) return;
      var a = (typeof AR !== 'undefined' && AR[id]) ? AR[id] : [1, 1];
      var gw = L.gw, gh = Math.round(gw * a[1] / a[0]);
      gh = clamp(gh, gw * 0.55, gw * 1.35);
      items.push({
        id: id, p: p, side: side, hook: -1,
        x: side * L.railX, y: L.railY + 14, z: L.firstZ + L.gap * i,
        bx: side * L.railX, by: L.railY + 14, bz: L.firstZ + L.gap * i,
        gw: gw, gh: gh, s: 1, fl: null
      });
    }
    railLeft.forEach(function (id, i) { add(id, -1, i); });
    railRight.forEach(function (id, i) { add(id, 1, i); });
  }

  function hooks() {
    return [
      { x: 0, y: 70 + L.mirrorH * 0.74, z: L.backZ + 130, s: 1 },
      { x: -L.mirrorW * 0.92, y: 70 + L.mirrorH * 0.50, z: L.backZ + 200, s: 0.50 },
      { x: L.mirrorW * 0.92, y: 70 + L.mirrorH * 0.50, z: L.backZ + 200, s: 0.50 }
    ];
  }

  function flyTo(it, hk, delay, instant) {
    var h = hooks()[hk];
    if (!h) return;
    var fit = Math.min((L.mirrorH * 0.62) / it.gh, (L.mirrorW * 0.80) / it.gw) * h.s;
    var to = { x: h.x, y: h.y, z: h.z, s: fit };
    if (instant) { it.x = to.x; it.y = to.y; it.z = to.z; it.s = to.s; it.fl = null; it.hook = hk; return; }
    it.fl = { fx: it.x, fy: it.y, fz: it.z, fs: it.s, tx: to.x, ty: to.y, tz: to.z, ts: to.s, t: -(delay || 0), dur: 470, hk: hk };
    it.hook = hk;
  }
  function backToRail(it, instant) {
    it.hook = -1;
    if (instant) { it.x = it.bx; it.y = it.by; it.z = it.bz; it.s = 1; it.fl = null; return; }
    it.fl = { fx: it.x, fy: it.y, fz: it.z, fs: it.s, tx: it.bx, ty: it.by, tz: it.bz, ts: 1, t: 0, dur: 420, hk: -1 };
  }
  function stepFlights(dt) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i], f = it.fl; if (!f) continue;
      f.t += dt; if (f.t < 0) continue;
      var p = f.t / f.dur; if (p > 1) p = 1;
      var e = easeInOutCubic(p), arc = Math.sin(Math.PI * e);
      it.x = f.fx + (f.tx - f.fx) * e;
      it.y = f.fy + (f.ty - f.fy) * e - arc * 60;
      it.z = f.fz + (f.tz - f.fz) * e + arc * 90;
      it.s = f.fs + (f.ts - f.fs) * e;
      if (p >= 1) { it.x = f.tx; it.y = f.ty; it.z = f.tz; it.s = f.ts; it.fl = null; }
    }
  }

  /* ---------- الرسم ---------- */
  var vign = null;
  function draw() {
    if (!W) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var backZ = L.backZ, w2 = L.w / 2, Hh = L.H;
    var frontZ = -cam.walk - 420;         // just behind the camera
    ctx.fillStyle = '#0C0A08'; ctx.fillRect(0, 0, W, H);

    // سقف
    poly([[-w2, Hh, backZ], [w2, Hh, backZ], [w2, Hh, frontZ], [-w2, Hh, frontZ]], '#201811');
    // أرضية
    var g = ctx.createLinearGradient(0, CY - H * 0.1, 0, H);
    g.addColorStop(0, '#3A2A1B'); g.addColorStop(0.45, '#5B4430'); g.addColorStop(1, '#6E5337');
    poly([[-w2, 0, backZ], [w2, 0, backZ], [w2, 0, frontZ], [-w2, 0, frontZ]], g);
    // حيطة خلفية
    var bg = ctx.createLinearGradient(0, CY - H * 0.4, 0, CY + H * 0.3);
    bg.addColorStop(0, '#4A3A2A'); bg.addColorStop(1, '#6B5540');
    poly([[-w2, 0, backZ], [w2, 0, backZ], [w2, Hh, backZ], [-w2, Hh, backZ]], bg);
    var wp = proj(0, Hh * 0.72, backZ);
    if (wp) {
      var wg2 = ctx.createRadialGradient(wp.x, wp.y, 0, wp.x, wp.y, Math.max(W, H) * 0.55);
      wg2.addColorStop(0, 'rgba(255,214,160,.16)'); wg2.addColorStop(1, 'rgba(255,214,160,0)');
      ctx.save(); ctx.beginPath();
      var c1 = proj(-w2, 0, backZ), c2 = proj(w2, 0, backZ), c3 = proj(w2, Hh, backZ), c4 = proj(-w2, Hh, backZ);
      if (c1 && c2 && c3 && c4) {
        ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y); ctx.closePath();
        ctx.clip(); ctx.fillStyle = wg2; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
    // حيطة شمال
    poly([[-w2, 0, backZ], [-w2, 0, frontZ], [-w2, Hh, frontZ], [-w2, Hh, backZ]], '#5C4835');
    // حيطة يمين
    poly([[w2, 0, backZ], [w2, 0, frontZ], [w2, Hh, frontZ], [w2, Hh, backZ]], '#4E3C2B');

    // سجادة
    poly([[-w2 * 0.22, 2, backZ + 40], [w2 * 0.22, 2, backZ + 40], [w2 * 0.22, 2, frontZ - 60], [-w2 * 0.22, 2, frontZ - 60]], '#6B2233');
    // خط ظل عند التقاء الحيطة بالأرض (AO)
    poly([[-w2, 0, backZ], [w2, 0, backZ], [w2, 130, backZ], [-w2, 130, backZ]], 'rgba(0,0,0,.28)');
    // بقعة نور دافية على الأرض
    var lp = proj(0, 2, L.backZ * 0.5);
    if (lp) {
      var lg = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, Math.max(W, H) * 0.40);
      lg.addColorStop(0, 'rgba(255,214,160,.22)'); lg.addColorStop(1, 'rgba(255,214,160,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    }

    // ستارة + باب على الحيطة الخلفية
    poly([[-w2 * 0.62, 60, backZ + 6], [-w2 * 0.36, 60, backZ + 6], [-w2 * 0.36, Hh * 0.78, backZ + 6], [-w2 * 0.62, Hh * 0.78, backZ + 6]], '#7A3547');
    poly([[w2 * 0.20, 0, backZ + 4], [w2 * 0.40, 0, backZ + 4], [w2 * 0.40, Hh * 0.74, backZ + 4], [w2 * 0.20, Hh * 0.74, backZ + 4]], '#E8DFCB');

    // خطوط ألواح على الحيطة الخلفية
    ctx.strokeStyle = 'rgba(0,0,0,.10)'; ctx.lineWidth = 1;
    for (var pi = -4; pi <= 4; pi++) {
      if (!pi) continue;
      var px1 = pi * w2 * 0.20;
      var pa = proj(px1, 0, backZ), pb = proj(px1, Hh, backZ);
      if (pa && pb) { ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); }
    }
    // نجفة السقف
    var lampP = proj(0, Hh - 60, L.backZ * 0.42);
    if (lampP) {
      var lr = Math.max(6, 34 * lampP.s);
      var lgr = ctx.createRadialGradient(lampP.x, lampP.y, 0, lampP.x, lampP.y, lr * 4.5);
      lgr.addColorStop(0, 'rgba(255,226,178,.75)'); lgr.addColorStop(0.30, 'rgba(255,205,145,.16)'); lgr.addColorStop(1, 'rgba(255,205,145,0)');
      ctx.fillStyle = lgr; ctx.beginPath(); ctx.arc(lampP.x, lampP.y, lr * 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFE9C6'; ctx.beginPath(); ctx.arc(lampP.x, lampP.y, lr * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,20,.5)'; ctx.lineWidth = Math.max(1, lr * 0.10);
      ctx.beginPath(); ctx.moveTo(lampP.x, lampP.y - lr * 0.42); ctx.lineTo(lampP.x, lampP.y - lr * 2.2); ctx.stroke();
    }
    drawMirror();

    // كونسول + نبات (أرضية)
    var cz = L.backZ + 620;
    poly([[-w2 * 0.50, 0, cz], [-w2 * 0.24, 0, cz], [-w2 * 0.24, 190, cz], [-w2 * 0.50, 190, cz]], '#6E5436');
    poly([[w2 * 0.40, 0, cz + 200], [w2 * 0.50, 0, cz + 200], [w2 * 0.50, 240, cz + 200], [w2 * 0.40, 240, cz + 200]], '#7A5C39');
    poly([[w2 * 0.40, 240, cz + 200], [w2 * 0.50, 240, cz + 200], [w2 * 0.47, 430, cz + 200], [w2 * 0.43, 430, cz + 200]], '#3E6B45');

    drawRails();

    // القطع: الأبعد الأول
    var sorted = items.slice().sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < sorted.length; i++) drawItem(sorted[i]);

    // فينييت
    if (!vign) {
      vign = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.78);
      vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(6,4,2,0.72)');
    }
    ctx.fillStyle = vign; ctx.fillRect(0, 0, W, H);
  }

  function drawRails() {
    var zs = L.firstZ, ze = L.firstZ + L.gap * 5.2, y = L.railY;
    [-1, 1].forEach(function (side) {
      var x = side * L.railX;
      // عمودين
      poly([[x - 8, 0, zs], [x + 8, 0, zs], [x + 8, y, zs], [x - 8, y, zs]], '#B08F52');
      poly([[x - 8, 0, ze], [x + 8, 0, ze], [x + 8, y, ze], [x - 8, y, ze]], '#8A6B45');
      // العارضة
      poly([[x - 6, y - 8, zs], [x + 6, y - 8, zs], [x + 6, y, ze], [x - 6, y, ze]], '#C9A862');
    });
  }

  function drawItem(it) {
    var pr = proj(it.x, it.y, it.z);
    if (!pr) return;
    var w = it.gw * it.s * pr.s, h = it.gh * it.s * pr.s;
    if (w < 2 || h < 2) return;
    var img = TEX[it.id];
    // ظل ناعم ورا القطعة (عمق)
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#120C07';
    ctx.beginPath();
    ctx.ellipse(pr.x + w * 0.06, pr.y + h * 0.55, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // العلاقة
    ctx.strokeStyle = 'rgba(46,40,32,.95)'; ctx.lineWidth = Math.max(1, h * 0.012);
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y - h * 0.10); ctx.lineTo(pr.x, pr.y + h * 0.02); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pr.x - w * 0.42, pr.y + h * 0.03);
    ctx.lineTo(pr.x + w * 0.42, pr.y + h * 0.03);
    ctx.stroke();
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, pr.x - w / 2, pr.y, w, h);
    } else {
      ctx.fillStyle = '#8A8A8A'; ctx.fillRect(pr.x - w / 2, pr.y, w, h);
    }
    if (it.hook === 0) {
      ctx.strokeStyle = 'rgba(203,241,59,.9)'; ctx.lineWidth = Math.max(2, w * 0.012);
      ctx.strokeRect(pr.x - w / 2, pr.y, w, h);
    }
    // تاج صغير بالسعر
    if (it.hook < 0 && w > 54) {
      var fs = clamp(w * 0.085, 7, 12);
      ctx.font = '400 ' + fs + 'px "Courier New",monospace';
      ctx.fillStyle = 'rgba(245,239,228,.94)';
      var label = egp(it.p.price);
      var tw = ctx.measureText(label).width + fs;
      ctx.fillRect(pr.x - w * 0.46, pr.y + h * 0.10, tw, fs * 1.7);
      ctx.fillStyle = '#171310';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, pr.x - w * 0.46 + tw / 2, pr.y + h * 0.10 + fs * 0.9);
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
  }

  function drawMirror() {
    var mw = L.mirrorW, mh = L.mirrorH, z = L.backZ + 6;
    var y0 = 70;
    var bl = proj(-mw / 2, y0, z), br = proj(mw / 2, y0, z), tp = proj(0, y0 + mh, z);
    if (!bl || !br || !tp) return;
    var x0 = bl.x, x1 = br.x, yTop = tp.y, yBot = bl.y;
    var wpx = x1 - x0, hpx = yBot - yTop;
    // إطار
    ctx.fillStyle = '#8A7350';
    roundRect(x0 - wpx * 0.055, yTop - hpx * 0.045, wpx * 1.11, hpx * 1.09, wpx * 0.4);
    ctx.fill();
    // زجاج
    var gg = ctx.createLinearGradient(x0, yTop, x1, yBot);
    gg.addColorStop(0, '#9FAEAF'); gg.addColorStop(.5, '#7C8B8C'); gg.addColorStop(1, '#65706F');
    ctx.save();
    ctx.beginPath();
    roundRect(x0, yTop, wpx, hpx, wpx * 0.36);
    ctx.clip();
    ctx.fillStyle = gg; ctx.fillRect(x0, yTop, wpx, hpx);
    // انعكاس الأرض والحائط
    var rg = ctx.createLinearGradient(0, yTop + hpx * 0.55, 0, yBot); rg.addColorStop(0, 'rgba(90,70,48,0)'); rg.addColorStop(1, 'rgba(70,52,34,.55)'); ctx.fillStyle = rg; ctx.fillRect(x0, yTop + hpx * 0.55, wpx, hpx * 0.45);
    // انعكاس القطع القريبة (إحساس إن المراية بتعكس الأوضة)
    var near = items.slice().sort(function (a, b) { return b.z - a.z; }).slice(0, 5);
    for (var ni = 0; ni < near.length; ni++) {
      var nit = near[ni]; if (nit.hook >= 0) continue;
      var nimg = TEX[nit.id]; if (!nimg || !nimg.complete) continue;
      var npr = proj(nit.x, nit.y, nit.z); if (!npr) continue;
      var nw = nit.gw * nit.s * npr.s * 0.5, nh = nit.gh * nit.s * npr.s * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.translate(x0 + wpx * (nit.side < 0 ? 0.22 : 0.78), yBot - hpx * 0.10);
      ctx.scale(1, -0.85);
      ctx.drawImage(nimg, -nw / 2, 0, nw, nh);
      ctx.restore();
    }
    // انعكاس القطع المعلقة قصادها
    for (var i = 0; i < items.length; i++) {
      var it = items[i]; if (it.hook < 0) continue;
      var img = TEX[it.id]; if (!img || !img.complete) continue;
      var pr = proj(it.x, it.y, it.z); if (!pr) continue;
      var w = it.gw * it.s * pr.s, h = it.gh * it.s * pr.s;
      ctx.save();
      ctx.globalAlpha = 0.30;
      ctx.translate(pr.x, pr.y + h);
      ctx.scale(1, -0.72);
      ctx.drawImage(img, -w / 2, 0, w, h);
      ctx.restore();
    }
    // مجسم المستخدم
    var hh = hpx * (body ? (0.50 + (body.h - 165) * 0.005) : 0.54);
    var bw = hpx * 0.085 * (body ? (0.58 + (body.w / Math.pow(body.h / 100, 2) - 19) * 0.05) : 1);
    var fx0 = x0 + wpx * 0.5, fbase = yBot - hpx * 0.02;
    ctx.fillStyle = 'rgba(40,46,46,.20)';
    ctx.beginPath();
    ctx.arc(fx0, fbase - hh * 0.90, bw * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx0 - bw * 1.5, fbase);
    ctx.quadraticCurveTo(fx0 - bw * 1.35, fbase - hh * 0.62, fx0 - bw * 0.75, fbase - hh * 0.80);
    ctx.lineTo(fx0 + bw * 0.75, fbase - hh * 0.80);
    ctx.quadraticCurveTo(fx0 + bw * 1.35, fbase - hh * 0.62, fx0 + bw * 1.5, fbase);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // لمعة
    var sg = ctx.createLinearGradient(x0, yTop, x1, yBot);
    sg.addColorStop(0.15, 'rgba(255,255,255,.30)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); roundRect(x0, yTop, wpx, hpx, wpx * 0.36); ctx.fill();
  }
  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------- حركة ---------- */
  var dragging = false, dragMoved = 0, lx = 0, ly = 0, lastT = 0, velYaw = 0, velPitch = 0, downTarget = null;
  function stepCam(dt) {
    if (!dragging && (spin.yaw || spin.pitch)) {
      tgt.yaw = clamp(tgt.yaw + spin.yaw * dt, -YAW_LIM, YAW_LIM);
      tgt.pitch = clamp(tgt.pitch + spin.pitch * dt, -PITCH_LIM, PITCH_LIM);
      var dec = Math.exp(-dt / 190);
      spin.yaw *= dec; spin.pitch *= dec;
      if (Math.abs(spin.yaw) < 0.006) spin.yaw = 0;
      if (Math.abs(spin.pitch) < 0.006) spin.pitch = 0;
      if (tgt.yaw <= -YAW_LIM || tgt.yaw >= YAW_LIM) spin.yaw = 0;
    }
    cam.yaw += (tgt.yaw - cam.yaw) * (1 - Math.exp(-dt / 0.05));
    cam.pitch += (tgt.pitch - cam.pitch) * (1 - Math.exp(-dt / 0.05));
    cam.walk += (tgt.walk - cam.walk) * (1 - Math.exp(-dt / 0.09));
    if (Math.abs(cam.yaw - tgt.yaw) < 0.01) cam.yaw = tgt.yaw;
    if (Math.abs(cam.pitch - tgt.pitch) < 0.01) cam.pitch = tgt.pitch;
    if (Math.abs(cam.walk - tgt.walk) < 0.1) cam.walk = tgt.walk;
  }
  var last = 0;
  function loop(ms) {
    if (!last) last = ms;
    var dt = Math.min(64, ms - last); last = ms;
    stepCam(dt); stepFlights(dt);
    draw();
    requestAnimationFrame(loop);
  }

  /* ---------- إدخال ---------- */
  var SENS = { y: 0.30, p: 0.10 };
  cvs.addEventListener('pointerdown', function (e) {
    dragging = true; dragMoved = 0; lx = e.clientX; ly = e.clientY;
    lastT = performance.now(); velYaw = 0; velPitch = 0; spin.yaw = 0; spin.pitch = 0;
    downTarget = hit(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    var t = performance.now(), dts = Math.max(8, t - lastT); lastT = t;
    var dY = dx * SENS.y, dP = dy * SENS.p;
    tgt.yaw = clamp(tgt.yaw + dY, -YAW_LIM, YAW_LIM);
    tgt.pitch = clamp(tgt.pitch + dP, -PITCH_LIM, PITCH_LIM);
    velYaw = velYaw * 0.7 + (dY / dts) * 0.3;
    velPitch = velPitch * 0.7 + (dP / dts) * 0.3;
    hideHint();
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    spin.yaw = clamp(velYaw, -0.14, 0.14);
    spin.pitch = clamp(velPitch, -0.05, 0.05);
    if (Math.abs(spin.yaw) < 0.012) spin.yaw = 0;
    if (Math.abs(spin.pitch) < 0.006) spin.pitch = 0;
    if (dragMoved < 10 && downTarget) pick(downTarget.id);
    downTarget = null;
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  cvs.addEventListener('wheel', function (e) {
    e.preventDefault();
    tgt.walk = clamp(tgt.walk + e.deltaY * 0.9, 0, L.walkMax);
    hideHint();
  }, { passive: false });
  document.getElementById('fwd').onclick = function () { tgt.walk = clamp(tgt.walk + 320, 0, L.walkMax); hideHint(); };
  document.getElementById('back').onclick = function () { tgt.walk = clamp(tgt.walk - 320, 0, L.walkMax); hideHint(); };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') tgt.walk = clamp(tgt.walk + 240, 0, L.walkMax);
    if (e.key === 'ArrowDown') tgt.walk = clamp(tgt.walk - 240, 0, L.walkMax);
    if (e.key === 'ArrowLeft') tgt.yaw = clamp(tgt.yaw - 6, -YAW_LIM, YAW_LIM);
    if (e.key === 'ArrowRight') tgt.yaw = clamp(tgt.yaw + 6, -YAW_LIM, YAW_LIM);
    if (e.key === 'Escape') closeSheet();
  });

  function hit(x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var pr = proj(it.x, it.y, it.z); if (!pr) continue;
      var w = it.gw * it.s * pr.s, h = it.gh * it.s * pr.s;
      if (x > pr.x - w / 2 && x < pr.x + w / 2 && y > pr.y && y < pr.y + h) {
        if (pr.d < bd) { bd = pr.d; best = it; }
      }
    }
    return best;
  }

  /* ---------- الاختيار واللوحة ---------- */
  var pendingPick = null;
  function firstAvailableSize(p, color) {
    var s = p.sizes.filter(function (sz) { return !(typeof comboOut === 'function' && comboOut(p, color, sz)); });
    return s[0] || p.sizes[0];
  }
  function suggest(p) {
    var pool = PRODUCTS.filter(function (x) { return String(x.id) !== String(p.id); });
    var other = pool.filter(function (x) { return x.category !== p.category; });
    var same = pool.filter(function (x) { return x.category === p.category; });
    return other.concat(same);
  }
  function pick(id) {
    if (!body) { askBody(); pendingPick = id; return; }
    var p = findProduct(id); if (!p) return;
    if (fitted === id) { openSheet(); return; }
    look.forEach(function (r) { var it = byId(r.id); if (it) backToRail(it); });
    look = [];
    look.push({ id: id, size: firstAvailableSize(p, p.colors[0]), color: p.colors[0], main: true });
    fitted = id;
    var it0 = byId(id); if (it0) flyTo(it0, 0, 0);
    suggest(p).slice(0, 2).forEach(function (sp, i) {
      look.push({ id: sp.id, size: firstAvailableSize(sp, sp.colors[0]), color: sp.colors[0], main: false, suggested: true });
      var it = byId(sp.id); if (it) flyTo(it, i + 1, 90 + i * 110);
    });
    openSheet();
    hideHint();
  }
  function byId(id) { for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i]; return null; }

  function openSheet() {
    sheetBody.innerHTML = '';
    if (!look.length) { closeSheet(); return; }
    look.forEach(function (r, idx) {
      var p = findProduct(r.id);
      var row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<div class="ph"><img src="' + (IMG[p.id] || p.image) + '" alt=""></div>' +
        '<div class="meta"><div class="nm">' + p.name + (idx === 0 ? '' : (r.suggested ? ' · اقتراح المراية' : '')) + '</div>' +
        '<div class="pr">' + egp(p.price) + ' ج.م</div><div class="opts"></div></div>' +
        '<button class="rm" aria-label="شيل">×</button>';
      var opts = row.querySelector('.opts');
      p.sizes.forEach(function (sz) {
        var b = document.createElement('button'); b.className = 'opt' + (sz === r.size ? ' on' : '');
        b.textContent = sizeLabel(sz);
        b.disabled = (typeof comboOut === 'function') ? !!comboOut(p, r.color, sz) : false;
        b.onclick = function () { r.size = sz; openSheet(); };
        opts.appendChild(b);
      });
      p.colors.forEach(function (c) {
        var b = document.createElement('button'); b.className = 'sw' + (c === r.color ? ' on' : '');
        b.title = c; b.style.background = COLOR_HEX[c] || '#9A9A9A';
        b.onclick = function () { r.color = c; if (comboOut(p, c, r.size)) r.size = firstAvailableSize(p, c); openSheet(); };
        opts.appendChild(b);
      });
      row.querySelector('.rm').onclick = function () { removeRow(idx); };
      sheetBody.appendChild(row);
    });
    var mainP = findProduct(look[0].id);
    var extra = suggest(mainP).filter(function (sp) { return !look.some(function (r) { return String(r.id) === String(sp.id); }); }).slice(0, 2);
    if (extra.length && look.length < 3) {
      var box = document.createElement('div'); box.className = 'sug';
      box.innerHTML = '<div class="lbl">المراية بتقول كمّل بـ</div>';
      extra.forEach(function (sp) {
        var it = document.createElement('div'); it.className = 'it';
        it.innerHTML = '<div class="ph"><img src="' + (IMG[sp.id] || sp.image) + '" alt=""></div><div class="nm">' + sp.name + '</div>' +
          '<div class="pr">' + egp(sp.price) + '</div><button>علّقها</button>';
        it.querySelector('button').onclick = function () {
          if (look.length >= 3) { toast('المراية شايلة ٣ قطع بالكتير'); return; }
          look.push({ id: sp.id, size: firstAvailableSize(sp, sp.colors[0]), color: sp.colors[0], main: false, suggested: true });
          var itm = byId(sp.id); if (itm) flyTo(itm, look.length - 1, 0);
          openSheet();
        };
        box.appendChild(it);
      });
      sheetBody.appendChild(box);
    }
    var total = look.reduce(function (s, r) { return s + findProduct(r.id).price; }, 0);
    var tot = document.createElement('div'); tot.className = 'total';
    tot.innerHTML = '<span>الإجمالي + شحن ٨٠ ج.م</span><b>' + egp(total + STORE.shipping) + ' ج.م</b>';
    sheetBody.appendChild(tot);
    var acts = document.createElement('div'); acts.className = 'acts';
    acts.innerHTML = '<button class="btn main" id="addAll">ضيفهم للسلة</button><a class="btn ghost" href="cart.html">روح للسلة</a>';
    sheetBody.appendChild(acts);
    var note = document.createElement('div'); note.className = 'note';
    note.textContent = 'القطع اللي معلّقة قصاد المراية هي اللي هتتضاف. تقدر تشيل أي واحدة من ×.';
    sheetBody.appendChild(note);
    acts.querySelector('#addAll').onclick = function () {
      look.forEach(function (r) {
        var p = findProduct(r.id);
        addToCart({ id: p.id, name: p.name, price: p.price, size: r.size, color: r.color, image: p.image, qty: 1 });
      });
      look.forEach(function (r) { var it = byId(r.id); if (it) backToRail(it); });
      look = []; fitted = null;
      closeSheet();
      toast('اتضاف للسلة ✓');
    };
    sheetEl.classList.add('on');
  }
  function closeSheet() { sheetEl.classList.remove('on'); }
  function removeRow(idx) {
    var r = look[idx];
    var it = byId(r.id); if (it) backToRail(it);
    look.splice(idx, 1);
    if (idx === 0) { fitted = look[0] ? look[0].id : null; if (look[0]) { var i2 = byId(look[0].id); if (i2) flyTo(i2, 0, 0); } }
    else look.forEach(function (x, i) { var i3 = byId(x.id); if (i3) flyTo(i3, i, 0); });
    openSheet();
  }
  document.getElementById('closeSheet').onclick = closeSheet;

  /* ---------- المقاس ---------- */
  function loadBody() {
    try { var raw = localStorage.getItem('fastyle_body_v1'); if (raw) { var b = JSON.parse(raw); if (b && b.h && b.w) body = b; } } catch (e) { }
  }
  function askBody() {
    modal.hidden = false;
    document.getElementById('bh').value = body ? body.h : 175;
    document.getElementById('bw').value = body ? body.w : 75;
  }
  document.getElementById('saveBody').onclick = function () {
    var h = parseInt(document.getElementById('bh').value, 10), w = parseInt(document.getElementById('bw').value, 10);
    if (!h || h < 140 || h > 210 || !w || w < 40 || w > 160) { toast('اكتب طول ووزن صح'); return; }
    body = { h: h, w: w };
    try { localStorage.setItem('fastyle_body_v1', JSON.stringify(body)); } catch (e) { }
    modal.hidden = true;
    if (pendingPick) { var id = pendingPick; pendingPick = null; pick(id); }
  };
  document.getElementById('skipBody').onclick = function () { modal.hidden = true; pendingPick = null; };
  var hintT = setTimeout(hideHint, 9000);
  function hideHint() { if (hint) hint.style.opacity = 0; clearTimeout(hintT); }

  /* ---------- تشغيل ---------- */
  layout();
  build();
  loadBody();
  if (qs.get('h') && qs.get('w')) body = { h: parseInt(qs.get('h'), 10), w: parseInt(qs.get('w'), 10) };
  if (qs.get('walk')) { cam.walk = tgt.walk = parseInt(qs.get('walk'), 10); }
  if (qs.get('yaw')) { cam.yaw = tgt.yaw = parseFloat(qs.get('yaw')); }
  if (qs.get('open')) { var pid = qs.get('open'); setTimeout(function () { pick(pid); }, 60); }
  window.addEventListener('resize', function () { layout(); }, { passive: true });
  window.addEventListener('orientationchange', function () { setTimeout(layout, 250); });
  requestAnimationFrame(loop);

  function screenList() {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], pr = proj(it.x, it.y, it.z);
      if (!pr) continue;
      var w = it.gw * it.s * pr.s, h = it.gh * it.s * pr.s;
      out.push({ id: it.id, x: pr.x, y: pr.y + h * 0.5, w: w, h: h, hook: it.hook });
    }
    return out;
  }
  window.__v4 = { cam: cam, tgt: tgt, items: items, look: function () { return look; }, pick: pick, draw: draw, screen: screenList, hit: hit };
})();
