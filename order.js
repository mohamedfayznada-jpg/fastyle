(function () {
  var root = document.getElementById('orderRoot');
  var qs = new URLSearchParams(location.search);
  var mode = qs.get('id') ? 'single' : 'cart';
  var items = [];

  if (mode === 'single') {
    var p = findProduct(qs.get('id'));
    if (p) {
      var size = qs.get('size') || (p.sizes.length === 1 ? p.sizes[0] : '');
      var color = qs.get('color') || (p.colors.length === 1 ? p.colors[0] : '');
      var qty = parseInt(qs.get('qty') || '1', 10) || 1;
      items = [{
        id: p.id, name: p.name, price: p.price, size: size, color: color,
        image: p.image, qty: Math.max(1, Math.min(99, qty)), src: p.src || 'angazny'
      }];
    }
  } else {
    items = getCart();
  }

  function subtotal() {
    return items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
  }
  /* الشحن حسب المحافظة وحسب مصدر القطع في السلة (ship.js). */
  var ship = null, shipNA = false;
  function totalNow() { return subtotal() + (ship || 0); }

  function emptyState(msg, link, linkText) {
    root.innerHTML = '<div class="panel" style="grid-column:1/-1"><div class="empty-state">' +
      '<img src="logo-header-s.png" alt="Fastyle — Clothing Brand" style="width:150px;height:auto">' +
      '<p>' + msg + '</p>' +
      '<a class="btn btn-gold" href="' + link + '">' + linkText + '</a>' +
      '</div></div>';
  }

  if (!items.length) {
    emptyState('السلة فاضية — اختار منتج الأول.', 'store.html', 'اتفرج على المنتجات');
    return;
  }

  if (mode === 'single' && (!items[0].size || !items[0].color)) {
    emptyState('اختار المقاس واللون من صفحة المنتج الأول.', 'product.html?id=' + items[0].id, 'ارجع للمنتج');
    return;
  }

  function itemsHtml() {
    return items.map(function (it) {
      return '<div class="oi">' +
        '<img src="' + it.image + '" alt="' + it.name + '" width="68" height="68">' +
        '<div><h4>' + it.name + '</h4>' +
          '<div class="meta">' + (it.size ? 'مقاس ' + it.size + ' · ' : '') + (it.color ? 'لون ' + it.color : '') + ' · الكمية ' + it.qty + '</div></div>' +
        '<div class="lp">' + priceText(it.price * it.qty) + '</div>' +
      '</div>';
    }).join('');
  }

  root.innerHTML =
    '<div>' +
      '<div class="panel">' +
        '<h2>طلبك</h2>' +
        '<div class="order-items">' + itemsHtml() + '</div>' +
        '<div style="margin-top:14px">' +
          '<div class="sum-row"><span>الإجمالي الفرعي (' + orderQtyText(items) + ' قطعة)</span><span>' + priceText(subtotal()) + '</span></div>' +
          '<div class="sum-row"><span>الشحن</span><span id="shipVal">حسب المحافظة</span></div>' +
          '<div class="sum-row total"><span>الإجمالي</span><b id="totVal">' + priceText(totalNow()) + '</b></div>' +
          '<div class="hint-line" id="shipHint" style="margin-top:8px">الشحن بيتحدد حسب المحافظة · بيتحصل عند الاستلام.</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px">' +
        '<h2>الشحن والدفع</h2>' +
        '<ul class="note-list">' +
          '<li><b>الدفع:</b> الدفع عند الاستلام — بتعاين الشحنة الأول. لو رفضت الاستلام، مصاريف الشحن بتتحسب عليك.</li>' +
          '<li><b>الشحن:</b> بيتحدد حسب المحافظة، وبيتحصل عند الاستلام.</li>' +
          '<li><b>التوصيل:</b> من ثلاثة إلى خمسة أيام عمل بعد تأكيد الطلب بالتليفون.</li>' +
          '<li><b>للاستفسار:</b> واتساب ' + STORE.whatsappDisplay + ' — للاستفسار بس، الطلب بيتم من الصفحة دي.</li>' +
        '</ul>' +
      '</div>' +
    '</div>' +
    '<div class="panel">' +
      '<h2>بيانات الطلب</h2>' +
      '<form id="orderForm" novalidate>' +
        '<div class="field"><label for="o-name">الاسم بالكامل</label>' +
          '<input id="o-name" name="name" type="text" autocomplete="name" placeholder="مثال: محمد أحمد علي"><div class="err"></div></div>' +
        '<div class="field"><label for="o-mobile">رقم الموبايل (إجباري)</label>' +
          '<input id="o-mobile" name="mobile" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx"><div class="err"></div></div>' +
        '<div class="field"><label for="o-mobile2">موبايل تاني (اختياري)</label>' +
          '<input id="o-mobile2" name="mobile2" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"><div class="err"></div></div>' +
        '<div class="field"><label for="o-gov">المحافظة</label>' +
          '<select id="o-gov" name="governorate"></select><div class="err"></div></div>' +
        '<div class="field"><label for="o-area">المنطقة</label>' +
          '<select id="o-area" name="area"></select><div class="err"></div></div>' +
        '<div class="field" id="freeWrap" style="display:none"><label for="o-city-free">اسم المنطقة</label>' +
          '<input id="o-city-free" name="cityfree" type="text" placeholder="اكتب اسم المنطقة"><div class="err"></div></div>' +
        '<div class="field"><label for="o-street">الشارع ورقم العمارة والدور</label>' +
          '<textarea id="o-street" name="street" placeholder="مثال: شارع 9، عمارة 12، الدور 3، شقة 5"></textarea><div class="err"></div></div>' +
        '<div class="field"><label for="o-landmark">علامة مميزة (اختياري)</label>' +
          '<input id="o-landmark" name="landmark" type="text" placeholder="مثال: جنب صيدلية العزبي"><div class="err"></div></div>' +
        '<div class="field"><label for="o-notes">ملاحظات (اختياري)</label>' +
          '<textarea id="o-notes" name="notes" placeholder="مثال: كلمني قبل التوصيل"></textarea></div>' +
        '<div id="formError" class="notice" style="display:none;border-color:rgba(224,105,63,.55)"></div>' +
        '<button class="btn btn-gold btn-block" id="submitBtn" type="submit" style="margin-top:4px">أكد الطلب</button>' +
        '<p class="hint-line" style="margin-top:10px;text-align:center">الدفع عند الاستلام · بتعاين الشحنة الأول<br>الشحن حسب المحافظة · بيتحصل عند الاستلام · هنكلمك على رقمك لتأكيد الطلب.</p>' +
      '</form>' +
    '</div>';

  var form = document.getElementById('orderForm');
  var gov = form.elements['governorate'];
  var areaSel = form.elements['area'];
  var freeWrap = document.getElementById('freeWrap');

  gov.innerHTML = '<option value="">اختار المحافظة</option>' +
    EO_GEO.cities.map(function (c) {
      return '<option value="' + c.name + '" data-cid="' + c.id + '">' + c.name + '</option>';
    }).join('');

  function currentCityId() {
    var opt = gov.options[gov.selectedIndex];
    return opt ? opt.getAttribute('data-cid') : null;
  }

  function fillAreas() {
    var cid = currentCityId();
    var list = (cid && EO_GEO.areas[cid]) ? EO_GEO.areas[cid] : [];
    areaSel.innerHTML = '<option value="">اختار المنطقة</option>' +
      list.map(function (a) { return '<option value="' + a.name + '">' + a.name + '</option>'; }).join('') +
      '<option value="__other__">مش في القائمة</option>';
    toggleFree();
  }

  function toggleFree() {
    freeWrap.style.display = areaSel.value === '__other__' ? '' : 'none';
  }

  function refreshShip() {
    var r = (typeof shipForCart === 'function') ? shipForCart(srcsOf(items), gov.value) : { price: null, na: false, unknown: true };
    ship = r.price; shipNA = !!r.na;
    var sv = document.getElementById('shipVal');
    var tv = document.getElementById('totVal');
    var hint = document.getElementById('shipHint');
    if (sv) sv.textContent = shipNA ? 'غير متاح' : (ship === null ? 'يتحدد عند التأكيد' : priceText(ship));
    if (tv) tv.textContent = priceText(totalNow());
    if (hint) hint.textContent = shipNA
      ? 'الشحن للمحافظة دي غير متاح — فيه قطعة في السلة مش بتتشحن هناك. شيلها أو اختار محافظة تانية.'
      : (ship === null ? 'الشحن للمحافظة دي بيتحدد عند التأكيد معانا على التليفون · بيتحصل عند الاستلام.' : 'الشحن ' + priceText(ship) + ' · بيتحصل عند الاستلام.');
  }
  gov.addEventListener('change', function () { fillAreas(); refreshShip(); });
  areaSel.addEventListener('change', toggleFree);
  fillAreas();
  refreshShip();

  function setErr(name, msg) {
    var el = form.elements[name];
    if (!el) return;
    var wrap = el.closest('.field');
    wrap.classList.add('bad');
    var e = wrap.querySelector('.err');
    if (e) e.textContent = msg;
    el.focus();
  }

  function clearErrs() {
    form.querySelectorAll('.field.bad').forEach(function (f) { f.classList.remove('bad'); });
    var fe = document.getElementById('formError');
    fe.style.display = 'none';
  }


  function notifyOwner(order, payload, data) {
    var url = (typeof STORE !== 'undefined' && STORE.formEndpoint) ? STORE.formEndpoint : '';
    if (!url) return Promise.resolve(false);
    var lines = payload.items.map(function (it, i) {
      return (i + 1) + ') ' + it.name + ' — كود ' + it.code + (it.size ? ' — مقاس ' + it.size : '') +
             (it.color ? ' — لون ' + it.color : '') + ' — ' + it.qty + ' × ' + it.price + ' = ' + (it.price * it.qty);
    }).join('\n');
    var body = {
      _subject: 'طلب جديد ' + order.order_no + ' — ' + data.name + ' — ' + order.subtotal + ' ج.م',
      _template: 'table',
      'رقم الطلب': order.order_no,
      'الاسم': data.name,
      'الموبايل': data.mobile,
      'موبايل 2': data.mobile2 || '-',
      'المحافظة': data.governorate,
      'المنطقة': data.city,
      'الشارع': data.street,
      'علامة مميزة': data.landmark || '-',
      'ملاحظات': data.notes || '-',
      'الأصناف': lines,
      'الإجمالي الفرعي': order.subtotal,
      'الشحن': (order.shipping == null ? 'يتحدد عند التأكيد' : order.shipping),
      'الإجمالي': order.total
    };
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearErrs();
    var v = function (n) { return (form.elements[n].value || '').trim(); };
    var data = {
      name: v('name'),
      mobile: v('mobile').replace(/[\s-]/g, ''),
      mobile2: v('mobile2').replace(/[\s-]/g, ''),
      governorate: v('governorate'),
      area: v('area'),
      city: v('cityfree'),
      street: v('street'),
      landmark: v('landmark'),
      notes: v('notes')
    };
    if (data.name.length < 3) return setErr('name', 'اكتب اسمك بالكامل');
    if (!/^01[0125][0-9]{8}$/.test(data.mobile)) return setErr('mobile', 'رقم موبايل مصري صح، مثال 01012345678');
    if (data.mobile2 && !/^01[0125][0-9]{8}$/.test(data.mobile2)) return setErr('mobile2', 'الرقم التاني مش صح — صححه أو سيبه فاضي');
    if (!data.governorate) return setErr('governorate', 'اختار المحافظة');
    if (shipNA) return setErr('governorate', 'الشحن للمحافظة دي غير متاح — فيه قطعة في السلة مش بتتشحن هناك');
    if (!data.area) return setErr('area', 'اختار المنطقة من القائمة');
    if (data.area === '__other__') {
      if (data.city.length < 3) return setErr('cityfree', 'اكتب اسم المنطقة');
      data.city = data.city;
    } else {
      data.city = data.area;
    }
    if (data.street.length < 5) return setErr('street', 'اكتب الشارع ورقم العمارة');

    var btn = document.getElementById('submitBtn');
    btn.disabled = true;
    btn.textContent = 'بنرسل الطلب…';

    var payload = {
      name: data.name, mobile: data.mobile, mobile2: data.mobile2,
      governorate: data.governorate, city: data.city, street: data.street,
      landmark: data.landmark, notes: data.notes, shipping: (ship === null ? null : ship),
      items: items.map(function (it) {
        return { code: String(it.id), name: it.name, size: it.size || '', color: it.color || '', qty: it.qty, price: it.price };
      })
    };

    sbRpc('fastyle_place_order', { p: payload }).then(function (res) {
      var order = {
        order_no: res.order_no, created_at: res.created_at, status: res.status || 'new',
        subtotal: res.subtotal, shipping: res.shipping, total: res.total,
        items: payload.items, name: data.name, mobile: data.mobile
      };
      saveLastOrder(order);
      if (mode !== 'single') saveCart([]);
      notifyOwner(order, payload, data).then(function (sent) { successView(order, sent); });
    }).catch(function (err) {
      btn.disabled = false;
      btn.textContent = 'أكد الطلب';
      var fe = document.getElementById('formError');
      fe.textContent = orderErrorMessage(err.code);
      fe.style.display = 'block';
      fe.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  function successView(o, notified) {
    var lines = o.items.map(function (it, i) {
      return (i + 1) + ') ' + it.name + (it.size ? ' — مقاس ' + it.size : '') + (it.color ? ' — لون ' + it.color : '') +
        ' — ' + it.qty + ' × ' + money(it.price) + ' = ' + money(it.price * it.qty) + ' ' + STORE.currency;
    }).join('\n');

    root.innerHTML = '<div style="grid-column:1/-1;max-width:660px;margin:0 auto;width:100%">' +
      '<div class="panel"><div class="success">' +
        '<div class="tick">✓</div>' +
        '<h2>طلبك اتسجل</h2>' +
        '<p>احتفظ برقم الطلب ده — بيه تتابع حالة طلبك في أي وقت.</p>' +
        '<p style="margin:12px 0"><span class="order-no"><b>' + o.order_no + '</b>' +
          '<button type="button" class="btn btn-ghost" id="copyNo" style="padding:7px 12px;font-size:11px">انسخ</button></span></p>' +
        '<span class="status-badge new">' + statusInfo(o.status).label + '</span>' +
        '<div class="kv" style="text-align:start">' +
          '<span>وقت الطلب</span><b>' + fmtDate(o.created_at) + '</b>' +
          '<span>طريقة الدفع</span><b>الدفع عند الاستلام (كاش)</b>' +
          '<span>الإجمالي الفرعي</span><b>' + priceText(o.subtotal) + '</b>' +
          '<span>الشحن</span><b>' + (o.shipping == null ? 'يتحدد عند التأكيد' : priceText(o.shipping)) + '</b>' +
          '<span>الإجمالي</span><b style="color:var(--gold)">' + priceText(o.total) + (o.shipping == null ? ' + الشحن' : '') + '</b>' +
          '<span>التوصيل</span><b>من ثلاثة إلى خمسة أيام عمل</b>' +
        '</div>' +
        '<div class="order-box">' + lines.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' +
        '<p>هنكلمك على <b dir="ltr">' + o.mobile + '</b> لتأكيد المقاس والعنوان قبل الشحن.</p>' +
        '<div class="buy-row" style="justify-content:center;margin-top:12px">' +
          '<a class="btn btn-gold" href="track.html">تتبع الطلب</a>' +
          '<a class="btn btn-ghost" href="' + orderInquiryLink(o.order_no) + '" target="_blank" rel="noopener">استفسار على واتساب</a>' +
        '</div>' +
        (notified ? '' : (
          '<div class="notify-warn" style="margin-top:12px;padding:12px 14px;border:1px solid #C0392B;border-radius:10px;background:#FFF3F0;color:#7B241C;font-size:13px;line-height:1.7">' +
            '<b>مهم:</b> طلبك اتسجل عندنا، بس إشعار المتجر ما اتبعتش. عشان نأكد الطلب بسرعة، ابعتلنا رقم الطلب على واتساب ' + STORE.whatsappDisplay + ' من <a href="' + orderInquiryLink(o.order_no) + '" target="_blank" rel="noopener" style="color:#7B241C;text-decoration:underline">الرابط ده</a>.' +
          '</div>'
        )) +
        '<p class="hint-line" style="margin-top:12px">الدفع عند الاستلام — بتعاين الشحنة الأول. لو رفضت الاستلام، مصاريف الشحن بتتحسب عليك.<br>الشحن ' + (o.shipping == null ? 'يتحدد عند التأكيد' : priceText(o.shipping)) + ' · الإجمالي ' + priceText(o.total) + (o.shipping == null ? ' + الشحن' : '') + '</p>' +
      '</div></div>' +
      '<div class="panel" style="margin-top:12px"><div class="empty-state" style="padding:8px">' +
        '<a class="btn btn-ghost" href="store.html">اتفرج على منتجات تانية</a>' +
      '</div></div>' +
    '</div>';

    var cp = document.getElementById('copyNo');
    if (cp) cp.addEventListener('click', function () {
      try {
        navigator.clipboard.writeText(o.order_no);
        cp.textContent = 'اتنسخ ✓';
      } catch (e) { toast('رقم الطلب: ' + o.order_no); }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
})();
