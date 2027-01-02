/* ============================================================================
   FASTYLE — Motion & Interaction Layer  (store-v2 demo build)
   ----------------------------------------------------------------------------
   Adds motion + interaction polish on top of the existing store. It never
   touches prices, cart contents, shipping or the order payload: every
   enhancement here is presentation only, and every one of them fails soft.
   Libraries (loaded from CDN, all optional at runtime):
     Motion 15        — animation engine (stagger, springs, orchestration)
     NumberFlow 0.6   — animated digits for counters and totals
     Bézier Easing 3  — custom curves for JS-driven scroll
   ========================================================================== */
(async function () {
  'use strict';

  window.__fxerr = window.__fxerr || [];
  window.addEventListener('error', function (e) { window.__fxerr.push('err: ' + e.message + ' @' + (e.filename || '') + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    window.__fxerr.push('rej: ' + ((r && (r.message || r)) || 'unknown'));
  });

  var step = function (n) { window.__fxstep = n; };
  step('boot');
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- motion tokens (mirrors fx.css) ---- */
  var T = { fast: 0.12, base: 0.2, slow: 0.32, reveal: 0.62 };
  var EASE_OUT = [0.16, 1, 0.3, 1];
  var EASE_INOUT = [0.65, 0, 0.35, 1];

  /* ---- load libraries, never block the page ---- */
  function load(url, ms) {
    return Promise.race([
      import(url).catch(function () { return null; }),
      new Promise(function (r) { setTimeout(function () { r(null); }, ms || 7000); })
    ]);
  }
  var libs = await Promise.all([
    load('https://cdn.jsdelivr.net/npm/motion@15.1.0/+esm'),
    load('https://cdn.jsdelivr.net/npm/number-flow@0.6.2/+esm'),
    load('https://cdn.jsdelivr.net/npm/bezier-easing@3.2.0/+esm')
  ]);
  var Motion = libs[0];
  var NFMod = libs[1];
  var Bez = libs[2] && (libs[2].default || libs[2]);

  if (Motion && REDUCED) Motion = null;          /* respect the OS setting */
  var animate = Motion ? Motion.animate : null;
  var stagger = Motion ? Motion.stagger : null;

  var NFClass = null;
  if (NFMod && NFMod.default) {
    NFClass = NFMod.default;
    try {
      if (!customElements.get('number-flow')) customElements.define('number-flow', NFClass);
    } catch (e) { NFClass = null; }
  }

  /* Bézier curves, evaluated in JS so scroll-driven values use the same feel
     as the CSS transitions. */
  var easeOutExpo = Bez ? Bez(0.16, 1, 0.3, 1) : function (t) { return t; };
  var easeSoft = Bez ? Bez(0.33, 0, 0.2, 1) : function (t) { return t; };

  document.documentElement.dataset.fx = 'ready';
  if (Motion) document.documentElement.classList.add('fx-motion');

  step('svg');
  /* ======================================================================
     1. SVG filter used by the liquid-glass rim (Liquid Glass React port)
     ==================================================================== */
  (function injectSvg() {
    if (document.getElementById('fx-svg')) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('id', 'fx-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML =
      '<filter id="fx-liquid" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.016" numOctaves="2" seed="9" result="noise"/>' +
        '<feGaussianBlur in="noise" stdDeviation="1.4" result="soft"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="soft" scale="9" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>';
    document.body.appendChild(svg);
  })();

  step('glass');
  /* ======================================================================
     2. Liquid glass header
     ==================================================================== */
  (function glass() {
    var nav = document.getElementById('siteNav');
    if (!nav) return;
    nav.classList.add('fx-glass');
    if (!nav.querySelector('.fx-glass-rim')) {
      var rim = document.createElement('span');
      rim.className = 'fx-glass-rim';
      rim.setAttribute('aria-hidden', 'true');
      var sheen = document.createElement('span');
      sheen.className = 'fx-glass-sheen';
      sheen.setAttribute('aria-hidden', 'true');
      nav.insertBefore(sheen, nav.firstChild);
      nav.insertBefore(rim, nav.firstChild);
    }
    var raf = 0;
    nav.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = nav.getBoundingClientRect();
        nav.style.setProperty('--fx-gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        nav.style.setProperty('--fx-gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }, { passive: true });
  })();

  step('marquee');
  /* ======================================================================
     3. Marquee — seamless, speed tied to width (Magic UI port)
     ==================================================================== */
  (function marquee() {
    var track = $('.ticker-track');
    if (!track) return;
    var items = track.children;
    if (!items.length) return;
    /* one set = half the track (the markup duplicates the list) */
    var oneSet = track.scrollWidth / 2;
    if (!oneSet) oneSet = track.scrollWidth;
    var seconds = Math.max(18, Math.round(oneSet / 52));
    track.style.setProperty('--fx-marq', seconds + 's');
    track.classList.add('fx-run');
  })();

  step('nf');
  /* ======================================================================
     4. NumberFlow — bag count, hero price, receipt totals
     ==================================================================== */
  var nfSeen = new WeakSet();

  function mountNumber(host, value, initial) {
    if (!NFClass) return false;
    var nf = host.querySelector('number-flow');
    if (!nf) {
      host.textContent = '';
      nf = document.createElement('number-flow');
      try { nf.locales = 'en-US'; } catch (e) {}
      host.appendChild(nf);
    }
    try { nf.update(Number(value) || 0); } catch (e) { return false; }
    return true;
  }

  /* replace the leading number of an element's first text node with a
     NumberFlow element, keeping the rest of the string (units, suffixes) */
  function flowFirstNumber(el) {
    if (!NFClass || !el || nfSeen.has(el)) return;
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    var m = node.nodeValue.match(/^(\s*)([\d,]+)/);
    if (!m) return;
    var value = Number(m[2].replace(/,/g, ''));
    if (!isFinite(value)) return;
    nfSeen.add(el);
    var rest = node.nodeValue.slice(m[0].length);
    var nf = document.createElement('number-flow');
    try { nf.locales = 'en-US'; } catch (e) {}
    node.nodeValue = m[1];
    el.insertBefore(nf, el.childNodes[1] || null);
    if (rest) el.appendChild(document.createTextNode(rest));
    try { nf.update(value); } catch (e) { nf.textContent = String(value); }
  }

  function flowPanel(root) {
    if (!NFClass || !root) return;
    $$('.num', root).forEach(flowFirstNumber);
    $$('.sum-line.tot b', root).forEach(flowFirstNumber);
    $$('.cr-qty span', root).forEach(flowFirstNumber);
    $$('.cr-price', root).forEach(flowFirstNumber);
  }

  /* bag counter — reimplemented so the animated digits survive updates.
     Same behaviour as the original: text + `.empty` class. */
  step('bag');
  (function bagCount() {
    if (typeof window.updateCartCount !== 'function' || typeof window.cartCount !== 'function') return;
    window.updateCartCount = function () {
      var n = window.cartCount();
      $$('[data-cart-count]').forEach(function (el) {
        el.classList.toggle('empty', n === 0);
        if (!mountNumber(el, n, false)) el.textContent = n;
      });
    };
    window.updateCartCount();
  })();

  step('hero');
  (function heroPrice() {
    var hp = document.getElementById('heroPrice');
    if (!hp) return;
    var raw = hp.textContent.replace(/,/g, '').trim();
    if (/^\d+$/.test(raw)) mountNumber(hp, Number(raw), true);
  })();

  step('totals');
  (function watchTotals() {
    var targets = ['drFoot', 'drBody', 'resCount', 'pdpBody'];
    var queued = false;
    function run() {
      queued = false;
      targets.forEach(function (id) { flowPanel(document.getElementById(id)); });
      demoNotice();
    }
    function schedule() { if (!queued) { queued = true; requestAnimationFrame(run); } }
    targets.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      new MutationObserver(schedule).observe(el, { childList: true, subtree: true });
    });
    run();
  })();

  /* ======================================================================
     4b. Preview build — the order screen must say nothing was saved
     ==================================================================== */
  function demoNotice() {
    if (!window.__FASTYLE_DEMO__) return;
    var body = document.getElementById('drBody');
    if (!body) return;
    var stamp = body.querySelector('.stamp-box');
    if (!stamp) return;
    var m = stamp.textContent.match(/DEMO-[A-Z0-9]+/);
    if (!m) return;
    if (!body.querySelector('.fx-demo-note')) {
      var note = document.createElement('div');
      note.className = 'fx-demo-note';
      note.innerHTML = '<strong>دي نسخة تجريبية</strong> — الطلب ده مش هيتسجل في قاعدة البيانات ومش هيتبعت لأي حد. المتجر الحقيقي زي ما هو.';
      body.insertBefore(note, body.firstChild);
    }
    if (stamp.getAttribute('data-demo') !== '1') {
      stamp.setAttribute('data-demo', '1');
      stamp.innerHTML = 'DEMO · NOT SAVED<br>' + m[0];
    }
    var drTitle = document.getElementById('drTitle');
    if (drTitle) drTitle.textContent = 'نسخة تجريبية — الطلب مش هيتسجل';
    var h3 = body.querySelector('h3');
    if (h3 && h3.getAttribute('data-demo') !== '1') {
      h3.setAttribute('data-demo', '1');
      h3.textContent = 'الطلب مش هيتسجل — نسخة تجريبية';
    }
    var p = body.querySelector('p');
    if (p && p.getAttribute('data-demo') !== '1') {
      p.setAttribute('data-demo', '1');
      p.textContent = 'التجربة وصلت لآخر خطوة بنجاح، لكن النسخة التجريبية مش بتسجّل أوردرات ولا بتبعت واتساب.';
    }
    var wa = document.getElementById('waSendBtn');
    if (wa && !wa.classList.contains('fx-off')) {
      wa.classList.add('fx-off');
      wa.removeAttribute('href');
      var s = wa.querySelector('span');
      if (s) s.textContent = 'واتساب متوقف في النسخة التجريبية';
    }
    $$('#drBody .cod-note').forEach(function (n) {
      if (n.textContent.indexOf('واتساب') >= 0) n.style.display = 'none';
    });
  }

  /* ======================================================================
     5. Section reveals + card entrance (BlurFade / AnimatedContent ports)
     ==================================================================== */
  step('reveals');
  (function reveals() {
    function showSection(sec) {
      var head = sec.querySelector('.sec-head');
      if (!head) return;
      var kids = $$('.sec-index, .sec-title, .sec-sub', head);
      kids.forEach(function (el, i) {
        if (animate) {
          animate(el, { opacity: [0, 1], y: [18, 0], filter: ['blur(7px)', 'blur(0px)'] },
            { duration: T.reveal, delay: i * 0.07, easing: EASE_OUT });
        } else {
          el.classList.add('fx-reveal');
          requestAnimationFrame(function () { el.classList.add('fx-in'); });
        }
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        showSection(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $$('.sec').forEach(function (s) { io.observe(s); });
  })();

  var cardSeen = new WeakSet();
  var firstGridPaint = true;
  function animateCards() {
    if (!animate) return;
    var cards = $$('#grid .card');
    /* the first batch is already on screen from the store's own render —
       mark it as seen so nothing restarts after the libraries finish loading */
    if (firstGridPaint) {
      firstGridPaint = false;
      cards.forEach(function (c) { cardSeen.add(c); });
      return;
    }
    var i = 0;
    cards.forEach(function (c) {
      if (cardSeen.has(c)) return;
      cardSeen.add(c);
      var d = Math.min(i, 11) * 0.035;
      i++;
      animate(c, { opacity: [0, 1], y: [16, 0] },
        { duration: 0.5, delay: d, easing: EASE_OUT });
    });
  }

  /* ======================================================================
     6. Magnetic primary buttons (React Bits Magnet port)
     ==================================================================== */
  step('magnet');
  (function magnet() {
    if (!animate) return;
    var current = null;
    document.addEventListener('pointermove', function (e) {
      if (window.innerWidth < 900) return;
      var el = e.target && e.target.closest ? e.target.closest('[data-fx-magnet]') : null;
      if (el !== current) {
        if (current) {
          animate(current, { x: 0, y: 0 },
            { type: 'spring', stiffness: 240, damping: 24, mass: 0.6 });
        }
        current = el;
      }
      if (!el) return;
      var r = el.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) * 0.3;
      var dy = (e.clientY - (r.top + r.height / 2)) * 0.42;
      el.style.transform = 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(1.04)';
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      if (current) { animate(current, { x: 0, y: 0 }, { duration: 0.3, easing: EASE_OUT }); current = null; }
    }, true);
  })();

  /* ======================================================================
     7. Click sparks (React Bits ClickSpark port)
     ==================================================================== */
  step('sparks');
  (function sparks() {
    if (REDUCED) return;
    var SEL = '[data-qadd], .wish-btn, #pdpAddBtn, #confirmBtn, .copy-pill, #goCk, .qd-sizes button';
    document.addEventListener('pointerdown', function (e) {
      var host = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (!host) return;
      var r = host.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var n = 12;
      for (var i = 0; i < n; i++) {
        var s = document.createElement('span');
        s.className = 'fx-spark' + (i % 2 ? ' big' : '');
        s.style.left = cx + 'px';
        s.style.top = cy + 'px';
        document.body.appendChild(s);
        var a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        var d = 38 + Math.random() * 46;
        (function (node, tx, ty) {
          if (animate) {
            animate(node, { x: [0, tx], y: [0, ty], opacity: [1, 0], scale: [1.4, 0.2] },
              { duration: 0.7, easing: EASE_OUT }).finished.then(function () { node.remove(); });
          } else {
            setTimeout(function () { node.remove(); }, 60);
          }
        })(s, Math.cos(a) * d, Math.sin(a) * d);
      }
    }, true);
  })();

  /* ======================================================================
     8. Drawer choreography — rows stagger in, panels get glass
     ==================================================================== */
  function watchClass(el, cb) {
    if (!el) return;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].attributeName === 'class') { cb(el.classList.contains('on')); return; }
      }
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
  }

  step('drawers');
  (function drawers() {
    ['drawer', 'wishDrawer'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.add('fx-glass-panel');
      watchClass(el, function (open) {
        if (!open) return;
        if (!animate) return;
        var rows = $$('.cart-row, .dr-body > *', el);
        if (!rows.length) return;
        animate(rows, { opacity: [0, 1], x: [18, 0] },
          { duration: 0.42, delay: stagger(0.045), easing: EASE_OUT });
      });
    });
    var foot = document.getElementById('drFoot');
    if (foot) foot.classList.add('fx-frost');
  })();

  /* ======================================================================
     9. Advanced-filter panel: stagger its controls when it opens
     ==================================================================== */
  step('adv');
  (function advPanel() {
    var panel = document.getElementById('advPanel');
    if (!panel || !animate) return;
    watchClass(panel, function (open) {
      if (!open) return;
      var items = $$('.adv-grp, .clear-btn', panel);
      animate(items, { opacity: [0, 1], y: [8, 0] },
        { duration: 0.32, delay: stagger(0.05), easing: EASE_OUT });
    });
  })();

  /* ======================================================================
     10. Eased scrolling (Bézier Easing) + hero scroll response
     ==================================================================== */
  function smoothScrollTo(targetY, ms) {
    var startY = window.scrollY;
    var dist = targetY - startY;
    if (Math.abs(dist) < 4) return;
    var t0 = performance.now();
    var dur = ms || 720;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, startY + dist * easeOutExpo(p));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  step('eased');
  (function easedScroll() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a || a.dataset.jump) return;                /* data-jump has its own handler */
      var id = a.getAttribute('href').slice(1);
      if (!id) return;
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      smoothScrollTo(target.getBoundingClientRect().top + window.scrollY - 64);
      history.replaceState(null, '', '#' + id);
    }, true);

    var top = document.getElementById('toTopBtn');
    if (top) {
      document.addEventListener('click', function (e) {
        if (!top.contains(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        smoothScrollTo(0, 640);
      }, true);
    }
  })();

  step('heroScroll');
  (function heroScroll() {
    var hero = document.getElementById('top');
    if (!hero) return;
    var overlay = hero.querySelector('.hero-overlay');
    var panes = $$('.split-pane', hero);
    var queued = false;
    function paint() {
      queued = false;
      var h = hero.offsetHeight || 1;
      var p = Math.min(1, Math.max(0, window.scrollY / h));
      var e = easeSoft(p);
      if (overlay) {
        overlay.style.transform = 'translateY(' + (e * 46).toFixed(2) + 'px)';
        overlay.style.opacity = String(Math.max(0, 1 - e * 1.05));
      }
      panes.forEach(function (pane, i) {
        pane.style.transform = 'translateY(' + (e * (i ? 22 : 34)).toFixed(2) + 'px)';
      });
    }
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    }, { passive: true });
    paint();
  })();

  /* ======================================================================
     11. Small interaction flourishes
     ==================================================================== */
  step('flourish');
  (function flourishes() {
    var themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        themeBtn.classList.add('fx-spin');
        setTimeout(function () { themeBtn.classList.remove('fx-spin'); }, 420);
      });
    }
    document.addEventListener('click', function (e) {
      var pill = e.target && e.target.closest ? e.target.closest('.copy-pill') : null;
      if (!pill) return;
      pill.classList.add('fx-copied');
      setTimeout(function () { pill.classList.remove('fx-copied'); }, 1700);
    });
    /* busy shimmer while the order is being submitted */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#confirmBtn') : null;
      if (!b) return;
      b.classList.add('fx-busy');
    }, true);
    /* lookbook: dragging state + double-click to reset the split */
    var stage = document.getElementById('lbStage');
    if (stage) {
      stage.addEventListener('pointerdown', function () { stage.classList.add('fx-dragging'); });
      window.addEventListener('pointerup', function () { stage.classList.remove('fx-dragging'); });
    }
  })();

  /* ======================================================================
     11b. INTENSIFY — cursor, 3D, split titles, clip reveals
     ==================================================================== */
  var FINE = window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 900;

  (function cursor() {
    if (!FINE) return;
    var dot = document.createElement('div');
    dot.className = 'fx-cursor';
    var ring = document.createElement('div');
    ring.className = 'fx-cursor-ring';
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    var mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my;
    document.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + (mx - 3.5) + 'px,' + (my - 3.5) + 'px)';
      var hot = e.target && e.target.closest
        ? e.target.closest('a, button, .card-media, .sw, .mood-btn, .tab-btn, .opt-btn') : null;
      ring.classList.toggle('hot', !!hot);
    }, { passive: true });
    document.addEventListener('pointerdown', function () { ring.classList.add('press'); }, true);
    document.addEventListener('pointerup', function () { ring.classList.remove('press'); }, true);
    (function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = 'translate(' + (rx - ring.offsetWidth / 2) + 'px,' + (ry - ring.offsetHeight / 2) + 'px)';
      requestAnimationFrame(loop);
    })();
  })();

  (function heroTilt() {
    var stage = document.querySelector('.hero-stage');
    if (!stage || !FINE) return;
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      stage.classList.add('fx-tilt');
      stage.style.transform = 'perspective(1300px) rotateY(' + (dx * 4).toFixed(2) + 'deg) rotateX(' +
        (-dy * 3).toFixed(2) + 'deg) scale(1.03)';
    });
    stage.addEventListener('pointerleave', function () {
      stage.classList.remove('fx-tilt');
      stage.style.transform = '';
    });
  })();

  (function cardTilt() {
    if (!FINE) return;
    document.addEventListener('pointermove', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.card-tilt') : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      t.style.transform = 'rotateY(' + ((x - 0.5) * 14).toFixed(2) + 'deg) rotateX(' +
        ((0.5 - y) * 12).toFixed(2) + 'deg) translateZ(10px) scale(1.015)';
      var sh = t.querySelector('.card-sheen');
      if (sh) {
        sh.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        sh.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.card-tilt') : null;
      if (t && !t.contains(e.relatedTarget)) t.style.transform = '';
    }, { passive: true });
  })();

  function splitTitle(el) {
    if (!el || el.dataset.fxSplit) return [];
    el.dataset.fxSplit = '1';
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    var inner = [];
    words.forEach(function (w, i) {
      var outer = document.createElement('span');
      outer.className = 'fx-word';
      var s = document.createElement('span');
      s.textContent = w;
      outer.appendChild(s);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      inner.push(s);
    });
    return inner;
  }

  (function titles() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var spans = splitTitle(en.target);
        if (!spans.length) return;
        if (animate) {
          animate(spans, { y: ['110%', '0%'] },
            { duration: 0.95, delay: stagger(0.07), easing: EASE_OUT });
        } else {
          spans.forEach(function (s) { s.style.transform = 'none'; });
        }
      });
    }, { threshold: 0.4 });
    $$('.sec-title').forEach(function (el) { io.observe(el); });
  })();

  (function clipReveals() {
    if (!animate) return;
    var targets = $$('.lookbook-stage');
    if (!targets.length) return;
    var reveal = function (el) { el.classList.add('fx-in'); };
    targets.forEach(function (el) {
      el.classList.add('fx-clip');
      /* safety net: never leave a section hidden if the observer never fires */
      setTimeout(function () { reveal(el); }, 2500);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        reveal(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ======================================================================
     12. Decorator — idempotent, re-runs after the store re-renders
     ==================================================================== */
  step('decorate');
  var decorating = false;
  function decorate() {
    if (decorating) return;
    decorating = true;
    try {
      $$('.btn-hero, .bag-btn, #goCk, #confirmBtn, #pdpAddBtn').forEach(function (el) {
        el.setAttribute('data-fx-magnet', '');
      });
      $$('.dr-cta, .btn-hero, .pdp-add, .dr-back').forEach(function (el) {
        el.classList.add('fx-shimmer');
      });
      var go = document.getElementById('goCk');
      if (go) go.classList.add('fx-beam');
      $$('.sec-index').forEach(function (el) { el.classList.add('fx-grad'); });
      $$('#grid .card-media').forEach(function (el) {
        if (!el.querySelector('.fx-spot-ring')) {
          var ring = document.createElement('span');
          ring.className = 'fx-spot-ring';
          ring.setAttribute('aria-hidden', 'true');
          el.appendChild(ring);
        }
      });
      animateCards();
      flowPanel(document.getElementById('drFoot'));
    } finally {
      decorating = false;
    }
  }

  decorate();
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; decorate(); });
  }).observe(document.body, { childList: true, subtree: true });

  /* demo tag — makes it obvious this is the preview build */
  step('tag');
  (function demoTag() {
    if (document.querySelector('.fx-demo-tag')) return;
    var a = document.createElement('a');
    a.className = 'fx-demo-tag';
    a.href = 'store.html';
    a.title = 'العودة للمتجر الحالي';
    a.innerHTML = '<i></i>DEMO · V2';
    document.body.appendChild(a);
  })();

  /* expose a tiny hook so the page can be inspected during QA */
  step('done');
  window.FX = {
    motion: !!Motion, numberFlow: !!NFClass, bezier: !!Bez,
    reduced: REDUCED,
    tokens: T,
    animate: animate,
    stagger: stagger
  };
})();
