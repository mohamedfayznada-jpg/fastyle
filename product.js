/* Fastyle — product page: gallery + zoom, color images, size guide + calculator, similar products */
(function () {
  var id = new URLSearchParams(location.search).get('id');
  var p = findProduct(id) || PRODUCTS[0];
  document.title = p.name + ' — Fastyle';

  var root = document.getElementById('pdp');
  var out = !isAvailable(p);
  var sel = { size: null, color: null, qty: 1 };
  var gIdx = 0;

  function isBlocked() {
    return !!(sel.size && sel.color && comboOut(p, sel.color, sel.size));
  }

  function colorState(c) {
    var s = colorStock(p, c);
    if (s === 0) return { disabled: true, tag: 'غير متاح' };
    if (s !== null && s <= 3) return { disabled: false, tag: 'آخر ' + s + ' قطع' };
    return { disabled: false, tag: '' };
  }

  function maxQty() {
    var s = sel.color ? colorStock(p, sel.color) : null;
    if (s === null) return 99;
    return Math.max(1, Math.min(99, s));
  }

  /* ---------- gallery ---------- */
  function gallery() {
    var perColor = p.colorImages && sel.color ? p.colorImages[sel.color] : null;
    var list = (perColor && perColor.length) ? perColor : (p.gallery && p.gallery.length ? p.gallery : [p.image]);
    return list;
  }

  function galleryHtml() {
    var list = gallery();
    if (gIdx >= list.length) gIdx = 0;
    var thumbs = list.length > 1
      ? '<div class="thumbs">' + list.map(function (src, i) {
          return '<button class="thumb' + (i === gIdx ? ' on' : '') + '" data-shot="' + i + '"><img src="' + src + '" alt=""></button>';
        }).join('') + '</div>'
      : '';
    return '<div class="pdp-media">' +
        '<button class="zoom-btn" type="button" data-zoom="1">تكبير الصورة</button>' +
        '<img id="mainImg" src="' + list[gIdx] + '" alt="' + p.name + '" width="900" height="900">' +
        thumbs +
      '</div>';
  }

  /* ---------- size guide ---------- */
  function weightRows() {
    if (!p.weight) return [];
    return p.sizes.map(function (s) { return { size: s, r: p.weight[s] }; })
      .filter(function (x) { return x.r && x.r.length === 2; });
  }

  function guideHtml() {
    var rows = weightRows();
    if (!rows.length) return '';
    return '<div class="modal" id="guideModal" hidden>' +
      '<div class="modal-card">' +
        '<button class="modal-x" type="button" data-close="1">✕</button>' +
        '<h3>دليل المقاسات — ' + p.name + '</h3>' +
        '<p class="modal-note">الأرقام دي تقديرية ومبنية على نطاق الوزن اللي التاجر حدده للموديل. المقاس النهائي بنأكده معاك في مكالمة التأكيد قبل الشحن.</p>' +
        '<table class="size-table"><thead><tr><th>المقاس</th><th>الوزن التقريبي</th></tr></thead><tbody>' +
          rows.map(function (x) {
            return '<tr data-row="' + x.size + '"><td>' + x.size + '</td><td>من ' + x.r[0] + ' لـ ' + x.r[1] + ' كجم</td></tr>';
          }).join('') +
        '</tbody></table>' +
        '<div class="calc">' +
          '<label for="w">وزنك بالكيلو</label>' +
          '<div class="calc-row"><input id="w" type="number" inputmode="numeric" min="30" max="160" placeholder="مثال: 82">' +
            '<button class="btn btn-ghost" type="button" data-calc="1">اقترح مقاس</button></div>' +
          '<div id="calcOut" class="calc-out"></div>' +
        '</div>' +
        '<p class="modal-note">لو وزنك بين مقاسين، خد الأكبر. ولو مش متأكد كلمنا على واتساب ' + STORE.whatsappDisplay + '.</p>' +
      '</div></div>';
  }

  function suggest(w) {
    var rows = weightRows();
    if (!rows.length) return null;
    for (var i = 0; i < rows.length; i++) {
      if (w >= rows[i].r[0] && w <= rows[i].r[1]) return rows[i].size;
    }
    if (w < rows[0].r[0]) return rows[0].size;
    return rows[rows.length - 1].size;
  }

  /* ---------- similar ---------- */
  function similarHtml() {
    var list = PRODUCTS.filter(function (x) { return x.id !== p.id && isAvailable(x); });
    var same = list.filter(function (x) { return x.category === p.category; });
    var pick = (same.length >= 3 ? same : same.concat(list.filter(function (x) { return x.category !== p.category; }))).slice(0, 4);
    if (!pick.length) return '';
    return '<section class="section wrap" id="similar" style="padding-top:26px">' +
      '<div class="section-head"><h2>منتجات مشابهة</h2><span class="hint">من نفس القسم</span></div>' +
      '<div class="grid" style="margin-top:12px">' + pick.map(function (x) {
        return '<article class="card">' +
          '<a class="card-media" href="product.html?id=' + x.id + '"><img src="' + x.image + '" alt="' + x.name + '" loading="lazy" width="600" height="600"></a>' +
          '<div class="card-body"><span class="card-cat">' + x.category + '</span>' +
            '<h3 class="card-name"><a href="product.html?id=' + x.id + '">' + x.name + '</a></h3>' +
            '<div class="card-foot"><span class="price">' + money(x.price) + ' <small>' + STORE.currency + '</small></span>' +
            '<a class="card-add" href="product.html?id=' + x.id + '">شوفه</a></div>' +
          '</div></article>';
      }).join('') + '</div></section>';
  }

  /* ---------- main render ---------- */
  function render() {
    var sizes = p.sizes.map(function (s) {
      var bs = !!(sel.color && comboOut(p, sel.color, s));
      return '<button class="opt' + (sel.size === s ? ' on' : '') + '" data-size="' + s + '"' +
        (bs ? ' disabled' : '') + '>' + s + (bs ? '<span class="tag">غير متاح</span>' : '') + '</button>';
    }).join('');
    var colors = p.colors.map(function (c) {
      var st = colorState(c);
      return '<button class="opt' + (sel.color === c ? ' on' : '') + '" data-color="' + c + '"' +
        (st.disabled ? ' disabled' : '') + '>' + c + (st.tag ? '<span class="tag">' + st.tag + '</span>' : '') + '</button>';
    }).join('');

    var blocked = isBlocked();
    var orderHref = 'order.html?id=' + encodeURIComponent(p.id) +
      (sel.size ? '&size=' + encodeURIComponent(sel.size) : '') +
      (sel.color ? '&color=' + encodeURIComponent(sel.color) : '') +
      '&qty=' + sel.qty;

    var stockPill = out
      ? '<span class="pill out">غير متاح حاليًا</span>'
      : (p.stock !== null && p.stock <= 35 ? '<span class="pill ok">كمية محدودة</span>' : '<span class="pill ok">متاح</span>');

    root.innerHTML = galleryHtml() +
      '<div>' +
        '<span class="card-cat">' + p.category + '</span>' +
        '<h1>' + p.name + '</h1>' +
        '<div class="p-price">' + money(p.price) + ' <small>' + STORE.currency + '</small></div>' +
        '<div class="p-meta">' + stockPill +
          '<span class="pill">الدفع عند الاستلام</span>' +
          '<span class="pill">شحن ' + money(STORE.shipping) + ' ' + STORE.currency + ' لكل المحافظات</span>' +
        '</div>' +
        '<p class="p-desc">' + p.desc + '</p>' +
        (p.sizes.length > 1
          ? '<div class="opt-group"><div class="opt-label"><span>المقاس</span>' +
              '<span class="opt-right">' + (sel.size || 'اختار مقاس') +
              (weightRows().length ? ' · <button class="link-btn" type="button" data-guide="1">دليل المقاسات</button>' : '') +
              '</span></div><div class="opts" data-group="size">' + sizes + '</div></div>'
          : '<div class="opt-group"><div class="opt-label"><span>المقاس</span><span>' + p.sizes[0] + '</span></div></div>') +
        (p.colors.length > 1
          ? '<div class="opt-group"><div class="opt-label"><span>اللون</span><span>' + (sel.color || 'اختار لون') + '</span></div><div class="opts" data-group="color">' + colors + '</div></div>'
          : '<div class="opt-group"><div class="opt-label"><span>اللون</span><span>' + p.colors[0] + '</span></div></div>') +
        '<div class="opt-group"><div class="opt-label"><span>الكمية</span></div>' +
          '<div class="qty"><button data-q="-1" aria-label="أقل">−</button><span id="qty">' + sel.qty + '</span><button data-q="1" aria-label="أكتر">+</button></div>' +
        '</div>' +
        (blocked ? '<p class="p-out">التركيبة دي (لون + مقاس) خلصت — اختار مقاس أو لون تاني.</p>' : '') +
        '<div class="buy-row">' +
          '<button class="btn btn-gold" id="add"' + ((out || blocked) ? ' disabled' : '') + '>' + ((out || blocked) ? 'غير متاح' : 'أضف للسلة') + '</button>' +
          '<a class="btn btn-ghost" id="orderNow" href="' + orderHref + '"' + ((out || blocked) ? ' style="pointer-events:none;opacity:.45"' : '') + '>اطلب دلوقتي</a>' +
        '</div>' +
        '<ul class="note-list ship-list">' +
          '<li><b>الشحن:</b> ' + money(STORE.shipping) + ' ج.م لكل المحافظات، بيتحسب مع الطلب.</li>' +
          '<li><b>الدفع:</b> كاش عند الاستلام لمندوب التوصيل — مفيش دفع أونلاين.</li>' +
          '<li><b>التوصيل:</b> بنكلمك نأكد المقاس والعنوان، وبنحدد معاك ميعاد التوصيل حسب المحافظة.</li>' +
          '<li><b>الاستبدال:</b> لو المقاس مش مظبوط كلمنا على واتساب ' + STORE.whatsappDisplay + ' وبنشوف الحل معاك.</li>' +
        '</ul>' +
      '</div>' +
      '<div class="sticky-buy">' +
        '<span class="price">' + money(p.price) + ' <small>' + STORE.currency + '</small></span>' +
        '<button class="btn btn-gold" id="add2"' + ((out || blocked) ? ' disabled' : '') + '>' + ((out || blocked) ? 'غير متاح' : 'أضف للسلة') + '</button>' +
      '</div>';

    if (out) document.body.classList.remove('has-sticky');
    else document.body.classList.add('has-sticky');

    var host = document.getElementById('guideHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'guideHost';
      document.body.appendChild(host);
    }
    host.innerHTML = guideHtml();

    var sim = document.getElementById('similar');
    if (sim) sim.remove();
    if (similarHtml()) root.insertAdjacentHTML('afterend', similarHtml());
  }

  function refresh() {
    render();
    var qEl = document.getElementById('qty');
    if (qEl) qEl.textContent = sel.qty;
  }

  /* ---------- lightbox ---------- */
  function openLightbox(src) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = '<button class="lb-x" type="button">✕</button>' +
      '<div class="lb-stage"><img src="' + src + '" alt="' + p.name + '"></div>' +
      '<p class="lb-hint">دوس على الصورة تكبّرها · اسحب عشان تتحرك</p>';
    document.body.appendChild(lb);
    document.body.style.overflow = 'hidden';
    var img = lb.querySelector('img');
    var zoomed = false, dragging = false, sx = 0, sy = 0, tx = 0, ty = 0;

    function close() {
      lb.remove();
      document.body.style.overflow = '';
    }
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });
    img.addEventListener('click', function (e) {
      e.stopPropagation();
      zoomed = !zoomed;
      if (!zoomed) { tx = 0; ty = 0; }
      img.style.transform = zoomed ? 'scale(2) translate(' + tx + 'px,' + ty + 'px)' : 'scale(1)';
      img.classList.toggle('is-zoom', zoomed);
    });
    img.addEventListener('pointerdown', function (e) {
      if (!zoomed) return;
      dragging = true; sx = e.clientX - tx; sy = e.clientY - ty;
      img.setPointerCapture(e.pointerId);
    });
    img.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      tx = e.clientX - sx; ty = e.clientY - sy;
      img.style.transform = 'scale(2) translate(' + tx + 'px,' + ty + 'px)';
    });
    img.addEventListener('pointerup', function () { dragging = false; });
  }

  /* ---------- events ---------- */
  function onClick(e) {
    var t = e.target;
    var sz = t.closest('[data-size]');
    var cl = t.closest('[data-color]');
    var q = t.closest('[data-q]');
    var shot = t.closest('[data-shot]');
    var zoom = t.closest('[data-zoom]');
    var guide = t.closest('[data-guide]');
    var closeM = t.closest('[data-close]');
    var calc = t.closest('[data-calc]');
    var useBtn = t.closest('[data-use]');

    if (shot) { gIdx = Number(shot.getAttribute('data-shot')); refresh(); return; }
    if (zoom) { openLightbox(gallery()[gIdx]); return; }
    if (guide) {
      var gm = document.getElementById('guideModal');
      if (gm) gm.hidden = false;
      return;
    }
    if (closeM) {
      var gm2 = document.getElementById('guideModal');
      if (gm2) gm2.hidden = true;
      return;
    }
    if (calc) {
      var w = Number((document.getElementById('w') || {}).value);
      var box = document.getElementById('calcOut');
      if (!w || w < 30 || w > 200) { box.innerHTML = '<span class="bad">اكتب وزنك بالكيلو (مثال: 82)</span>'; return; }
      var s = suggest(w);
      if (!s) { box.innerHTML = '<span class="bad">مفيش دليل مقاسات للموديل ده.</span>'; return; }
      box.innerHTML = 'المقاس المناسب ليك: <b>' + s + '</b> ' +
        '<button class="btn btn-gold" type="button" data-use="' + s + '" style="padding:8px 14px;font-size:12px;margin-inline-start:8px">استخدم المقاس ده</button>';
      return;
    }
    if (useBtn) {
      var sv = useBtn.getAttribute('data-use');
      sel.size = sv;
      var gm3 = document.getElementById('guideModal');
      if (gm3) gm3.hidden = true;
      refresh();
      toast('اخترنا مقاس ' + sv);
      return;
    }
    if (sz) { sel.size = sz.getAttribute('data-size'); refresh(); return; }
    if (cl && !cl.disabled) {
      sel.color = cl.getAttribute('data-color');
      gIdx = 0;
      var m = maxQty();
      if (sel.qty > m) sel.qty = m;
      refresh(); return;
    }
    if (q) {
      var d = Number(q.getAttribute('data-q'));
      sel.qty = Math.max(1, Math.min(maxQty(), sel.qty + d));
      document.getElementById('qty').textContent = sel.qty;
      return;
    }
    if (t.id === 'orderNow') {
      if (out || isBlocked()) { e.preventDefault(); return; }
      if (!sel.size) { e.preventDefault(); toast('اختار المقاس الأول'); return; }
      if (!sel.color) { e.preventDefault(); toast('اختار اللون الأول'); return; }
      return;
    }
    if (t.id === 'add' || t.id === 'add2') {
      if (out) return;
      if (isBlocked()) { toast('المقاس ده غير متاح في اللون ده'); return; }
      if (!sel.size) { toast('اختار المقاس الأول'); return; }
      if (!sel.color) { toast('اختار اللون الأول'); return; }
      addToCart({ id: p.id, name: p.name, price: p.price, size: sel.size, color: sel.color, image: p.image, qty: sel.qty });
    }
  }

  document.addEventListener('click', onClick);

  // preselect
  if (p.sizes.length === 1) sel.size = p.sizes[0];
  var firstColor = p.colors.filter(function (c) { return colorStock(p, c) !== 0; })[0] || null;
  if (p.colors.length === 1) sel.color = firstColor;

  render();
})();
