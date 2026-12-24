/* Fastyle — product page */
(function () {
  var id = new URLSearchParams(location.search).get('id');
  var p = findProduct(id) || PRODUCTS[0];
  document.title = p.name + ' — Fastyle';

  var root = document.getElementById('pdp');
  var out = !isAvailable(p);
  var sel = { size: null, color: null, qty: 1 };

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

    root.innerHTML = '' +
      '<div class="pdp-media">' +
        '<img src="' + p.image + '" alt="' + p.name + '" width="900" height="900">' +
      '</div>' +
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
          ? '<div class="opt-group"><div class="opt-label"><span>المقاس</span><span>' + (sel.size || 'اختار مقاس') + '</span></div><div class="opts" data-group="size">' + sizes + '</div></div>'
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
        '<div class="notice"><b>إزاي طلبك بيتأكد؟</b> بعد ما تبعت الطلب، هيتواصل معاك حد من فريق Fastyle على رقمك عشان يأكد المقاس والعنوان قبل الشحن. الدفع عند الاستلام.</div>' +
      '</div>' +
      '<div class="sticky-buy">' +
        '<span class="price">' + money(p.price) + ' <small>' + STORE.currency + '</small></span>' +
        '<button class="btn btn-gold" id="add2"' + ((out || blocked) ? ' disabled' : '') + '>' + ((out || blocked) ? 'غير متاح' : 'أضف للسلة') + '</button>' +
      '</div>';

    if (out) document.body.classList.remove('has-sticky');
    else document.body.classList.add('has-sticky');
  }

  function onClick(e) {
    var t = e.target;
    var sz = t.closest('[data-size]');
    var cl = t.closest('[data-color]');
    var q = t.closest('[data-q]');
    if (sz) { sel.size = sz.getAttribute('data-size'); refresh(); return; }
    if (cl && !cl.disabled) {
      sel.color = cl.getAttribute('data-color');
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

  function refresh() {
    render();
    var qEl = document.getElementById('qty');
    if (qEl) qEl.textContent = sel.qty;
  }

  root.addEventListener('click', onClick);

  // preselect: single option auto-selected, otherwise first available
  if (p.sizes.length === 1) sel.size = p.sizes[0];
  var firstColor = p.colors.filter(function (c) { return colorStock(p, c) !== 0; })[0] || null;
  if (p.colors.length === 1) sel.color = firstColor;

  render();
})();
