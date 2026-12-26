/* Fastyle — order page, new preview: English primary, Arabic small underneath */
(function () {
  var FX = window.FX;
  var bi = FX.bi;

  var root = document.getElementById('orderRoot');
  var qs = new URLSearchParams(location.search);
  var mode = qs.get('id') ? 'single' : 'cart';
  var items = [];

  if (mode === 'single') {
    var p = FX.normalize(findAny(qs.get('id')));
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
  var ship = null, shipNA = false;
  function totalNow() { return subtotal() + (ship || 0); }

  function emptyState(en, ar, link, linkText) {
    root.innerHTML = '<div class="panel" style="grid-column:1/-1"><div class="empty-state">' +
      '<img src="logo-header-s.png" alt="Fastyle — Clothing Brand" style="width:150px;height:auto">' +
      '<p>' + bi(en, ar) + '</p>' +
      '<a class="btn btn-gold" href="' + link + '">' + linkText + '</a>' +
      '</div></div>';
  }

  if (!items.length) {
    emptyState('Your bag is empty — pick a piece first.', 'السلة فاضية، اختار منتج الأول.',
      'new.html', bi('Shop the drop', 'اتفرج على المنتجات'));
    return;
  }

  if (mode === 'single' && (!items[0].size || !items[0].color)) {
    emptyState('Choose your size and colour on the product page first.', 'اختار المقاس واللون من صفحة المنتج الأول.',
      'new-product.html?id=' + encodeURIComponent(items[0].id), bi('Back to the piece', 'ارجع للمنتج'));
    return;
  }

  function enOf(it) {
    var q = findAny(it.id);
    return q ? FX.enName(q) : '';
  }

  function itemsHtml() {
    return items.map(function (it) {
      var colEn = it.color ? FX.colorEn(it.color) : '';
      var bits = [];
      if (it.size) bits.push(/^[A-Za-z0-9 ]+$/.test(it.size) ? bi('Size ' + it.size, 'مقاس ' + it.size) : bi('One size', it.size));
      if (it.color) bits.push(colEn ? bi(colEn, it.color) : it.color);
      bits.push(bi('Qty ' + it.qty, 'الكمية'));
      return '<div class="oi">' +
        '<img src="' + it.image + '" alt="' + it.name + '" width="68" height="68">' +
        '<div><h4>' + (enOf(it) || it.name) + '<small>' + it.name + '</small></h4>' +
          '<div class="meta">' + bits.join('') + '</div></div>' +
        '<div class="lp">' + priceText(it.price * it.qty) + '</div>' +
      '</div>';
    }).join('');
  }

  root.innerHTML =
    '<div>' +
      '<div class="panel">' +
        '<h2>' + bi('Your order', 'طلبك') + '</h2>' +
        '<div class="order-items">' + itemsHtml() + '</div>' +
        '<div style="margin-top:14px">' +
          '<div class="sum-row"><span>' + bi('Subtotal (' + orderQtyText(items) + ')', 'الإجمالي الفرعي') + '</span><span>' + priceText(subtotal()) + '</span></div>' +
          '<div class="sum-row"><span>' + bi('Shipping', 'الشحن') + '</span><span id="shipVal">' + bi('By governorate', 'حسب المحافظة') + '</span></div>' +
          '<div class="sum-row total"><span>' + bi('Total', 'الإجمالي') + '</span><b id="totVal">' + priceText(totalNow()) + '</b></div>' +
          '<div class="hint-line" id="shipHint" style="margin-top:8px">' + bi('Shipping is set by governorate and collected on delivery.', 'الشحن بيتحدد حسب المحافظة · بيتحصل عند الاستلام.') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px">' +
        '<h2>' + bi('Shipping & payment', 'الشحن والدفع') + '</h2>' +
        '<ul class="note-list">' +
          '<li><span class="en-line"><b>Payment:</b> cash on delivery, and you check the parcel first. If you refuse the parcel, the shipping cost is charged to you.</span><span class="ar-line">الدفع عند الاستلام، وبتعاين الشحنة الأول. لو رفضت الاستلام، مصاريف الشحن بتتحسب عليك.</span></li>' +
          '<li><span class="en-line"><b>Shipping:</b> set by governorate, collected on delivery.</span><span class="ar-line">الشحن بيتحدد حسب المحافظة، وبيتحصل عند الاستلام.</span></li>' +
          '<li><span class="en-line"><b>Delivery:</b> three to five working days after we confirm your order by phone.</span><span class="ar-line">من ثلاثة إلى خمسة أيام عمل بعد تأكيد الطلب بالتليفون.</span></li>' +
          '<li><span class="en-line"><b>Support:</b> WhatsApp ' + STORE.whatsappDisplay + ' for questions only, orders go through this page.</span><span class="ar-line">واتساب ' + STORE.whatsappDisplay + ' للاستفسار بس، الطلب بيتم من الصفحة دي.</span></li>' +
        '</ul>' +
      '</div>' +
    '</div>' +
    '<div class="panel">' +
      '<h2>' + bi('Your details', 'بيانات الطلب') + '</h2>' +
      '<form id="orderForm" novalidate>' +
        '<div class="field"><label for="o-name">' + bi('Full name', 'الاسم بالكامل') + '</label>' +
          '<input id="o-name" name="name" type="text" autocomplete="name" placeholder="محمد أحمد علي"><div class="err"></div></div>' +
        '<div class="field"><label for="o-mobile">' + bi('Mobile number', 'رقم الموبايل') + '</label>' +
          '<input id="o-mobile" name="mobile" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx"><div class="err"></div></div>' +
        '<div class="field"><label for="o-mobile2">' + bi('Second mobile (optional)', 'موبايل تاني اختياري') + '</label>' +
          '<input id="o-mobile2" name="mobile2" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"><div class="err"></div></div>' +
        '<div class="field"><label for="o-gov">' + bi('Governorate', 'المحافظة') + '</label>' +
          '<select id="o-gov" name="governorate"></select><div class="err"></div></div>' +
        '<div class="field"><label for="o-area">' + bi('Area', 'المنطقة') + '</label>' +
          '<select id="o-area" name="area"></select><div class="err"></div></div>' +
        '<div class="field" id="freeWrap" style="display:none"><label for="o-city-free">' + bi('Area name', 'اسم المنطقة') + '</label>' +
          '<input id="o-city-free" name="cityfree" type="text" placeholder="اكتب اسم المنطقة"><div class="err"></div></div>' +
        '<div class="field"><label for="o-street">' + bi('Street, building, floor', 'الشارع ورقم العمارة والدور') + '</label>' +
          '<textarea id="o-street" name="street" placeholder="مثال: شارع 9، عمارة 12، الدور 3، شقة 5"></textarea><div class="err"></div></div>' +
        '<div class="field"><label for="o-landmark">' + bi('Landmark (optional)', 'علامة مميزة اختياري') + '</label>' +
          '<input id="o-landmark" name="landmark" type="text" placeholder="مثال: جنب صيدلية العزبي"><div class="err"></div></div>' +
        '<div class="field"><label for="o-notes">' + bi('Notes (optional)', 'ملاحظات اختياري') + '</label>' +
          '<textarea id="o-notes" name="notes" placeholder="مثال: كلمني قبل التوصيل"></textarea></div>' +
        '<div id="formError" class="notice" style="display:none;border-color:rgba(224,105,63,.55)"></div>' +
        '<button class="btn btn-gold btn-block" id="submitBtn" type="submit" style="margin-top:4px">' + bi('Place order', 'أكد الطلب') + '</button>' +
        '<p class="hint-line" style="margin-top:10px;text-align:center">' +
          bi('Cash on delivery · you check the parcel first · we call you to confirm',
             'الدفع عند الاستلام · بتعاين الشحنة الأول · هنكلمك على رقمك لتأكيد الطلب') + '</p>' +
      '</form>' +
    '</div>';

  var form = document.getElementById('orderForm');
  var gov = form.elements['governorate'];
  var areaSel = form.elements['area'];
  var freeWrap = document.getElementById('freeWrap');

  gov.innerHTML = '<option value="">Select governorate — اختار المحافظة</option>' +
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
    areaSel.innerHTML = '<option value="">Select area — اختار المنطقة</option>' +
      list.map(function (a) { return '<option value="' + a.name + '">' + a.name + '</option>'; }).join('') +
      '<option value="__other__">Not listed — مش في القائمة</option>';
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
    if (sv) sv.innerHTML = shipNA ? bi('Not available', 'غير متاح')
      : (ship === null ? bi('Set on confirmation', 'يتحدد عند التأكيد') : priceText(ship));
    if (tv) tv.textContent = priceText(totalNow());
    if (hint) hint.innerHTML = shipNA
      ? bi('Shipping is not available for this governorate because one piece in the bag cannot ship there. Remove it or pick another governorate.',
           'الشحن للمحافظة دي غير متاح — فيه قطعة في السلة مش بتتشحن هناك. شيلها أو اختار محافظة تانية.')
      : (ship === null
          ? bi('Shipping for this governorate is set with you on the phone. Collected on delivery.',
               'الشحن للمحافظة دي بيتحدد عند التأكيد معانا على التليفون · بيتحصل عند الاستلام.')
          : bi('Shipping ' + priceText(ship) + ' · collected on delivery.', 'الشحن ' + priceText(ship) + ' · بيتحصل عند الاستلام.'));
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
    if (data.mobile2 && !/^01[0125][0-9]{8}$/.test(data.mobile2)) return setErr('mobile2', 'الرقم التاني مش صح، صححه أو سيبه فاضي');
    if (!data.governorate) return setErr('governorate', 'اختار المحافظة');
    if (shipNA) return setErr('governorate', 'الشحن للمحافظة دي غير متاح — فيه قطعة في السلة مش بتتشحن هناك');
    if (!data.area) return setErr('area', 'اختار المنطقة من القائمة');
    if (data.area === '__other__') {
      if (data.city.length < 3) return setErr('cityfree', 'اكتب اسم المنطقة');
    } else {
      data.city = data.area;
    }
    if (data.street.length < 5) return setErr('street', 'اكتب الشارع ورقم العمارة');

    var btn = document.getElementById('submitBtn');
    btn.disabled = true;
    btn.innerHTML = bi('Sending…', 'بنرسل الطلب…');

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
      btn.innerHTML = bi('Place order', 'أكد الطلب');
      var fe = document.getElementById('formError');
      fe.textContent = orderErrorMessage(err.code);
      fe.style.display = 'block';
      fe.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  function successView(o, notified) {
    var lines = o.items.map(function (it, i) {
      return (i + 1) + ') ' + it.name + (it.size ? ' — ' + it.size : '') + (it.color ? ' — ' + it.color : '') +
        ' — ' + it.qty + ' × ' + money(it.price) + ' = ' + money(it.price * it.qty) + ' ' + STORE.currency;
    }).join('\n');

    root.innerHTML = '<div style="grid-column:1/-1;max-width:660px;margin:0 auto;width:100%">' +
      '<div class="panel"><div class="success">' +
        '<div class="tick">✓</div>' +
        '<h2>' + bi('Order received', 'طلبك اتسجل') + '</h2>' +
        '<p>' + bi('Keep this order number — you can track your order with it any time.', 'احتفظ برقم الطلب ده، بيه تتابع حالة طلبك في أي وقت.') + '</p>' +
        '<p style="margin:12px 0"><span class="order-no"><b>' + o.order_no + '</b>' +
          '<button type="button" class="btn btn-ghost" id="copyNo" style="padding:7px 12px;font-size:11px">' + bi('Copy', 'انسخ') + '</button></span></p>' +
        '<span class="status-badge new">' + statusInfo(o.status).label + '</span>' +
        '<div class="kv" style="text-align:start">' +
          '<span>' + bi('Placed', 'وقت الطلب') + '</span><b>' + fmtDate(o.created_at) + '</b>' +
          '<span>' + bi('Payment', 'طريقة الدفع') + '</span><b>' + bi('Cash on delivery', 'الدفع عند الاستلام') + '</b>' +
          '<span>' + bi('Subtotal', 'الإجمالي الفرعي') + '</span><b>' + priceText(o.subtotal) + '</b>' +
          '<span>' + bi('Shipping', 'الشحن') + '</span><b>' + (o.shipping == null ? bi('Set on confirmation', 'يتحدد عند التأكيد') : priceText(o.shipping)) + '</b>' +
          '<span>' + bi('Total', 'الإجمالي') + '</span><b style="color:var(--gold)">' + priceText(o.total) + (o.shipping == null ? ' + ' + bi('shipping', 'الشحن') : '') + '</b>' +
          '<span>' + bi('Delivery', 'التوصيل') + '</span><b>' + bi('3–5 working days', 'من ثلاثة إلى خمسة أيام عمل') + '</b>' +
        '</div>' +
        '<div class="order-box">' + lines.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' +
        '<p>' + bi('We will call you on', 'هنكلمك على') + ' <b dir="ltr">' + o.mobile + '</b> ' + bi('to confirm size and address before shipping.', 'لتأكيد المقاس والعنوان قبل الشحن.') + '</p>' +
        '<div class="buy-row" style="justify-content:center;margin-top:12px">' +
          '<a class="btn btn-gold" href="track.html">' + bi('Track order', 'تتبع الطلب') + '</a>' +
          '<a class="btn btn-ghost" href="' + orderInquiryLink(o.order_no) + '" target="_blank" rel="noopener">' + bi('Ask on WhatsApp', 'استفسار على واتساب') + '</a>' +
        '</div>' +
        (notified ? '' : (
          '<div class="notify-warn" style="margin-top:12px;padding:12px 14px;border:1px solid #C0392B;border-radius:10px;background:#FFF3F0;color:#7B241C;font-size:13px;line-height:1.7">' +
            bi('Important: your order is saved, but the store notification did not go through. To confirm faster, send us the order number on WhatsApp ' + STORE.whatsappDisplay + '.',
               'مهم: طلبك اتسجل، بس إشعار المتجر ما اتبعتش. عشان نأكد الطلب بسرعة ابعتلنا رقم الطلب على واتساب.') +
          '</div>'
        )) +
        '<p class="hint-line" style="margin-top:12px">' +
          bi('Cash on delivery · you check the parcel first · shipping ' + (o.shipping == null ? 'set on confirmation' : priceText(o.shipping)),
             'الدفع عند الاستلام · بتعاين الشحنة الأول · الشحن ' + (o.shipping == null ? 'يتحدد عند التأكيد' : priceText(o.shipping))) + '</p>' +
      '</div></div>' +
      '<div class="panel" style="margin-top:12px"><div class="empty-state" style="padding:8px">' +
        '<a class="btn btn-ghost" href="new.html">' + bi('Keep shopping', 'اتفرج على منتجات تانية') + '</a>' +
      '</div></div>' +
    '</div>';

    var cp = document.getElementById('copyNo');
    if (cp) cp.addEventListener('click', function () {
      try {
        navigator.clipboard.writeText(o.order_no);
        cp.innerHTML = bi('Copied ✓', 'اتنسخ');
      } catch (e) { toast('Order ' + o.order_no); }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
})();
