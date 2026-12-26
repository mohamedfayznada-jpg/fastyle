/* Fastyle — product page, new preview: English primary, Arabic small underneath */
(function () {
  var FX = window.FX;
  var bi = FX.bi;

  var id = new URLSearchParams(location.search).get('id');
  var p = FX.normalize(findAny(id) || PRODUCTS[0]);
  document.title = FX.enName(p) + ' — ' + p.name + ' | Fastyle';

  var root = document.getElementById('pdp');
  var out = !isAvailable(p);
  var sel = { size: null, color: null, qty: 1 };
  var gIdx = 0;

  function isBlocked() {
    return !!(sel.size && sel.color && comboOut(p, sel.color, sel.size));
  }

  function colorState(c) {
    var s = colorStock(p, c);
    if (s === 0) return { disabled: true, tag: bi('Sold out', 'خلص') };
    if (s !== null && s <= 3) return { disabled: false, tag: bi('Last ' + s, 'آخر ' + s) };
    return { disabled: false, tag: '' };
  }

  function maxQty() {
    var s = sel.color ? colorStock(p, sel.color) : null;
    if (s === null) return 99;
    return Math.max(1, Math.min(99, s));
  }

  function fitLine() {
    if (!p.fit || p.fit.maxKg == null) return '';
    var ar = p.fit.minKg ? ('من ' + p.fit.minKg + ' لـ ' + p.fit.maxKg + ' كجم')
                         : ('حتى ' + p.fit.maxKg + ' كجم');
    var en = p.fit.minKg ? (p.fit.minKg + '–' + p.fit.maxKg + ' kg') : ('up to ' + p.fit.maxKg + ' kg');
    return bi(en, ar);
  }

  function colorLabel(c) {
    var en = FX.colorEn(c);
    return en ? bi(en, c) : c;
  }

  function note(labelEn, ar) {
    return '<li><b>' + labelEn + '</b><span class="ar-line">' + ar + '</span></li>';
  }

  /* ---------- gallery ---------- */
  function gallery() {
    var perColor = (p.colorImages && sel.color) ? p.colorImages[sel.color] : null;
    var list = null;
    if (typeof perColor === 'string' && perColor) list = [perColor];
    else if (Array.isArray(perColor) && perColor.length) list = perColor;
    if (!list) {
      if (Array.isArray(p.gallery) && p.gallery.length) list = p.gallery;
      else if (typeof p.gallery === 'string' && p.gallery) list = [p.gallery];
      else list = [p.image];
    }
    return Array.isArray(list) ? list : [list];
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
        '<button class="zoom-btn" type="button" data-zoom="1">' + bi('Zoom', 'تكبير') + '</button>' +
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

  function sizeRows() {
    var rows = weightRows();
    if (rows.length) return rows;
    if (p.fit && p.fit.maxKg != null) return [{ size: p.fit.label, r: [p.fit.minKg, p.fit.maxKg] }];
    return [];
  }

  function guideHtml() {
    var rows = sizeRows();
    if (!rows.length) return '';
    return '<div class="modal" id="guideModal" hidden>' +
      '<div class="modal-card">' +
        '<button class="modal-x" type="button" data-close="1">✕</button>' +
        '<h3>' + bi('Size guide', 'دليل المقاسات') + '</h3>' +
        '<p class="modal-note">' + bi('Weight ranges are the maker\u2019s estimate. We confirm the final size with you on the confirmation call.',
            'الأرقام تقديرية من التاجر، والمقاس النهائي بنأكده معاك في مكالمة التأكيد.') + '</p>' +
        '<table class="size-table"><thead><tr><th>' + bi('Size', 'المقاس') + '</th><th>' + bi('Weight', 'الوزن') + '</th></tr></thead><tbody>' +
          rows.map(function (x) {
            var cell = (x.r[0] == null)
              ? bi('Up to ' + x.r[1] + ' kg', 'حتى ' + x.r[1] + ' كجم')
              : bi(x.r[0] + ' – ' + x.r[1] + ' kg', 'من ' + x.r[0] + ' لـ ' + x.r[1] + ' كجم');
            return '<tr data-row="' + x.size + '"><td>' + x.size + '</td><td>' + cell + '</td></tr>';
          }).join('') +
        '</tbody></table>' +
        '<div class="calc">' +
          '<label for="w">' + bi('Your weight (kg)', 'وزنك بالكيلو') + '</label>' +
          '<div class="calc-row"><input id="w" type="number" inputmode="numeric" min="30" max="160" placeholder="82">' +
            '<button class="btn btn-ghost" type="button" data-calc="1">' + bi('Suggest a size', 'اقترح مقاس') + '</button></div>' +
          '<div id="calcOut" class="calc-out"></div>' +
        '</div>' +
        '<p class="modal-note">' + bi('Between two sizes? Take the larger one. Not sure? Message us on WhatsApp ' + STORE.whatsappDisplay + '.',
            'لو وزنك بين مقاسين خد الأكبر. ومش متأكد؟ كلمنا واتساب ' + STORE.whatsappDisplay + '.') + '</p>' +
      '</div></div>';
  }

  function suggest(w) {
    var rows = sizeRows();
    if (!rows.length) return null;
    for (var i = 0; i < rows.length; i++) {
      var lo = rows[i].r[0] == null ? 0 : rows[i].r[0];
      if (w >= lo && w <= rows[i].r[1]) return rows[i].size;
    }
    if (w < (rows[0].r[0] == null ? 0 : rows[0].r[0])) return rows[0].size;
    return rows[rows.length - 1].size;
  }

  /* ---------- similar ---------- */
  function similarHtml() {
    var all = (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []).concat(typeof WOMEN !== 'undefined' ? WOMEN : []);
    var list = all.filter(function (x) { return x.id !== p.id && isAvailable(x); });
    var same = list.filter(function (x) { return x.category === p.category; });
    var pick = (same.length >= 3 ? same : same.concat(list.filter(function (x) { return x.category !== p.category; }))).slice(0, 4);
    if (!pick.length) return '';
    return '<section class="section wrap" id="similar" style="padding-top:26px">' +
      '<div class="section-head"><h2>' + bi('You may also like', 'منتجات مشابهة') + '</h2>' +
        '<span class="hint">' + bi('From the same edit', 'من نفس القسم') + '</span></div>' +
      '<div class="grid" style="margin-top:12px">' + pick.map(function (x) {
        return '<article class="card">' +
          '<a class="card-media" href="new-product.html?id=' + encodeURIComponent(x.id) + '"><img src="' + x.image + '" alt="' + (x.name || '') + '" loading="lazy" width="600" height="600"></a>' +
          '<div class="card-body"><span class="card-cat">' + FX.catEn(x.category) + '</span>' +
            '<h3 class="card-name"><a href="new-product.html?id=' + encodeURIComponent(x.id) + '">' + (x.name || '') + '</a></h3>' +
            '<div class="card-foot"><span class="price">' + money(x.price) + ' <small>' + STORE.currency + '</small></span>' +
            '<a class="card-add" href="new-product.html?id=' + encodeURIComponent(x.id) + '">' + bi('View', 'شوفه') + '</a></div>' +
          '</div></article>';
      }).join('') + '</div></section>';
  }

  /* ---------- main render ---------- */
  function render() {
    var sizes = p.sizes.map(function (s) {
      var bs = !!(sel.color && comboOut(p, sel.color, s));
      return '<button class="opt' + (sel.size === s ? ' on' : '') + '" data-size="' + s + '"' +
        (bs ? ' disabled' : '') + '>' + s + (bs ? '<span class="tag">' + bi('Sold out', 'غير متاح') + '</span>' : '') + '</button>';
    }).join('');
    var colors = p.colors.map(function (c) {
      var st = colorState(c);
      return '<button class="opt' + (sel.color === c ? ' on' : '') + '" data-color="' + c + '"' +
        (st.disabled ? ' disabled' : '') + '>' + colorLabel(c) + (st.tag ? '<span class="tag">' + st.tag + '</span>' : '') + '</button>';
    }).join('');

    var blocked = isBlocked();
    var orderHref = 'new-order.html?id=' + encodeURIComponent(p.id) +
      (sel.size ? '&size=' + encodeURIComponent(sel.size) : '') +
      (sel.color ? '&color=' + encodeURIComponent(sel.color) : '') +
      '&qty=' + sel.qty;

    var stockPill = out
      ? '<span class="pill out">' + bi('Sold out', 'غير متاح حاليًا') + '</span>'
      : (p.stock !== null && p.stock !== undefined && p.stock <= 35
          ? '<span class="pill ok">' + bi('Low stock', 'كمية محدودة') + '</span>'
          : '<span class="pill ok">' + bi('In stock', 'متاح') + '</span>');

    var addLabel = (out || blocked) ? bi('Sold out', 'غير متاح') : bi('Add to bag', 'أضف للسلة');

    root.innerHTML = galleryHtml() +
      '<div>' +
        '<span class="pdp-cat">' + bi(FX.catEn(p.category), p.category) + '</span>' +
        '<h1>' + FX.enName(p) + '<small>' + p.name + '</small></h1>' +
        '<div class="p-price">' + money(p.price) + ' <small>' + STORE.currency + '</small></div>' +
        '<div class="p-meta">' + stockPill +
          '<span class="pill">' + bi('Cash on delivery', 'الدفع عند الاستلام') + '</span>' +
          '<span class="pill">' + bi('Shipping by governorate', 'الشحن حسب المحافظة') + '</span>' +
        '</div>' +
        (p.desc ? '<div class="p-about-h">' + bi('About this piece', 'عن القطعة') + '</div><p class="p-desc">' + p.desc + '</p>' : '') +
        (p.sizes.length > 1
          ? '<div class="opt-group"><div class="opt-label">' + bi('Size', 'المقاس') +
              '<span class="opt-right">' + (sel.size ? sel.size : bi('Select size', 'اختار مقاس')) +
              ((weightRows().length || (p.fit && p.fit.maxKg != null)) ? ' · <button class="link-btn" type="button" data-guide="1">' + bi('Size guide', 'دليل المقاسات') + '</button>' : '') +
              '</span></div><div class="opts" data-group="size">' + sizes + '</div></div>'
          : '<div class="opt-group"><div class="opt-label">' + bi('Size', 'المقاس') +
              '<span class="opt-right">' + bi(p.sizes[0], 'مقاس ' + p.sizes[0]) +
              ((p.fit && p.fit.maxKg != null) ? ' · <button class="link-btn" type="button" data-guide="1">' + bi('Size guide', 'دليل المقاسات') + '</button>' : '') +
              '</span></div>' +
              (p.fit && p.fit.maxKg != null ? '<div class="fit-line">' + fitLine() + '</div>' : '') +
            '</div>') +
        (p.colors.length > 1
          ? '<div class="opt-group"><div class="opt-label">' + bi('Colour', 'اللون') +
              '<span class="opt-right">' + (sel.color ? colorLabel(sel.color) : bi('Select colour', 'اختار لون')) + '</span></div>' +
              '<div class="opts" data-group="color">' + colors + '</div></div>'
          : (p._stdColor ? '' : '<div class="opt-group"><div class="opt-label">' + bi('Colour', 'اللون') +
              '<span class="opt-right">' + colorLabel(p.colors[0]) + '</span></div></div>')) +
        '<div class="opt-group"><div class="opt-label">' + bi('Quantity', 'الكمية') + '</div>' +
          '<div class="qty"><button data-q="-1" aria-label="Less">−</button><span id="qty">' + sel.qty + '</span><button data-q="1" aria-label="More">+</button></div>' +
        '</div>' +
        (blocked ? '<p class="p-out">' + bi('That colour and size are sold out.', 'التركيبة دي (لون + مقاس) خلصت، اختار غيرها.') + '</p>' : '') +
        '<div class="buy-row">' +
          '<button class="btn btn-gold" id="add"' + ((out || blocked) ? ' disabled' : '') + '>' + addLabel + '</button>' +
          '<a class="btn btn-ghost" id="orderNow" href="' + orderHref + '"' + ((out || blocked) ? ' style="pointer-events:none;opacity:.45"' : '') + '>' + bi('Buy now', 'اطلب دلوقتي') + '</a>' +
        '</div>' +
        '<ul class="note-list ship-list">' +
          note('Shipping', 'الشحن بيتحدد حسب المحافظة، وبيتحصل عند الاستلام.') +
          note('Payment', 'الدفع كاش لمندوب التوصيل عند الاستلام، مفيش دفع أونلاين.') +
          note('Delivery', 'من ثلاثة إلى خمسة أيام عمل بعد تأكيد الطلب بالتليفون.') +
          note('Exchange', 'لو المقاس مش مظبوط كلمنا على واتساب ' + STORE.whatsappDisplay + ' وبنشوف الحل معاك.') +
        '</ul>' +
      '</div>' +
      '<div class="sticky-buy">' +
        '<span class="price">' + money(p.price) + ' <small>' + STORE.currency + '</small></span>' +
        '<button class="btn btn-gold" id="add2"' + ((out || blocked) ? ' disabled' : '') + '>' + addLabel + '</button>' +
      '</div>';

    if (out) {
      document.body.classList.remove('has-sticky');
    } else if ('IntersectionObserver' in window) {
      var buy = document.getElementById('add');
      if (buy) {
        var io = new IntersectionObserver(function (entries) {
          document.body.classList.toggle('has-sticky', !entries[0].isIntersecting);
        }, { threshold: 0.2 });
        io.observe(buy);
      } else {
        document.body.classList.add('has-sticky');
      }
    } else {
      document.body.classList.add('has-sticky');
    }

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
      '<p class="lb-hint">' + bi('Tap the photo to zoom, drag to move', 'دوس على الصورة تكبّرها واسحب عشان تتحرك') + '</p>';
    document.body.appendChild(lb);
    document.body.style.overflow = 'hidden';
    var pushed = true;
    try { history.pushState({ fastyleZoom: 1 }, ''); } catch (e) { pushed = false; }
    var img = lb.querySelector('img');
    var zoomed = false, dragging = false, sx = 0, sy = 0, tx = 0, ty = 0;

    function close(fromPop) {
      if (!lb.parentNode) return;
      lb.remove();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', escKey);
      window.removeEventListener('popstate', onPop);
      if (!fromPop && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    }
    function onPop() { if (pushed) { pushed = false; close(true); } }
    function escKey(e) { if (e.key === 'Escape') close(); }
    window.addEventListener('popstate', onPop);
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', escKey);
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
      if (!w || w < 30 || w > 200) { box.innerHTML = '<span class="bad">' + bi('Enter your weight in kg (e.g. 82)', 'اكتب وزنك بالكيلو، مثال 82') + '</span>'; return; }
      var s = suggest(w);
      if (!s) { box.innerHTML = '<span class="bad">' + bi('No size guide for this piece.', 'مفيش دليل مقاسات للموديل ده.') + '</span>'; return; }
      box.innerHTML = bi('Your size: ' + s, 'المقاس المناسب ليك') +
        ' <button class="btn btn-gold" type="button" data-use="' + s + '" style="padding:8px 14px;font-size:12px;margin-inline-start:8px">' + bi('Use ' + s, 'استخدمه') + '</button>';
      return;
    }
    if (useBtn) {
      var sv = useBtn.getAttribute('data-use');
      sel.size = sv;
      var gm3 = document.getElementById('guideModal');
      if (gm3) gm3.hidden = true;
      refresh();
      toast('Size ' + sv + ' selected — اتحدد المقاس');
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
      if (!sel.size) { e.preventDefault(); toast('Select a size first — اختار المقاس الأول'); return; }
      if (!sel.color) { e.preventDefault(); toast('Select a colour first — اختار اللون الأول'); return; }
      return;
    }
    if (t.id === 'add' || t.id === 'add2') {
      if (out) return;
      if (isBlocked()) { toast('That size is sold out in this colour — المقاس ده غير متاح في اللون ده'); return; }
      if (!sel.size) { toast('Select a size first — اختار المقاس الأول'); return; }
      if (!sel.color) { toast('Select a colour first — اختار اللون الأول'); return; }
      addToCart({
        id: p.id, name: p.name, price: p.price, size: sel.size, color: sel.color,
        image: p.image, qty: sel.qty
      });
      toast('Added to bag — اتضاف للسلة ✓');
    }
  }

  document.addEventListener('click', onClick);

  if (p.sizes.length === 1) sel.size = p.sizes[0];
  var firstColor = p.colors.filter(function (c) { return colorStock(p, c) !== 0; })[0] || null;
  if (p.colors.length === 1) sel.color = firstColor;

  render();
})();
