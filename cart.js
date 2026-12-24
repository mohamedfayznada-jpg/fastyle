/* Fastyle — cart + order form */
(function () {
  var listEl = document.getElementById('cartList');
  var summaryEl = document.getElementById('summary');
  var formEl = document.getElementById('orderForm');
  var panelEl = document.getElementById('orderPanel');
  var layoutEl = document.getElementById('cartLayout');

  function render() {
    var items = getCart();
    updateCartCount();

    if (!items.length) {
      layoutEl.innerHTML =
        '<div class="panel"><div class="empty-state">' +
        '<img src="logo-mf.png" alt="Fastyle">' +
        '<p>السلة فاضية لسه.</p>' +
        '<a class="btn btn-gold" href="index.html">اتفرج على المنتجات</a>' +
        '</div></div>';
      return;
    }

    listEl.innerHTML = items.map(function (it) {
      return '<div class="cart-item">' +
        '<img src="' + it.image + '" alt="' + it.name + '" width="76" height="76">' +
        '<div>' +
          '<h3>' + it.name + '</h3>' +
          '<div class="meta">' + (it.size ? 'مقاس ' + it.size + ' · ' : '') + (it.color ? 'لون ' + it.color : '') + '</div>' +
          '<div class="qty" style="margin-top:6px">' +
            '<button data-q="-1" data-key="' + it.key + '">−</button>' +
            '<span>' + it.qty + '</span>' +
            '<button data-q="1" data-key="' + it.key + '">+</button>' +
          '</div>' +
          '<button class="rm" data-rm="' + it.key + '">شيل من السلة</button>' +
        '</div>' +
        '<div class="line-price">' + money(it.price * it.qty) + ' <small style="color:var(--muted);font-size:10px">' + STORE.currency + '</small></div>' +
      '</div>';
    }).join('');

    var sub = cartSubtotal();
    summaryEl.innerHTML =
      '<div class="row"><span>الإجمالي الفرعي</span><span>' + priceText(sub) + '</span></div>' +
      '<div class="row"><span>الشحن (لكل المحافظات)</span><span>' + priceText(STORE.shipping) + '</span></div>' +
      '<div class="row total"><span>الإجمالي</span><b>' + priceText(sub + STORE.shipping) + '</b></div>' +
      '<div class="hint-line" style="margin-top:8px">الدفع عند الاستلام — الكاش لمندوب التوصيل.</div>';
  }

  listEl.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]');
    var rm = e.target.closest('[data-rm]');
    var items = getCart();
    if (q) {
      var key = q.getAttribute('data-key');
      var d = Number(q.getAttribute('data-q'));
      items.forEach(function (it) {
        if (it.key === key) {
          var p = findProduct(it.id);
          var cap = 99;
          var cs = p ? colorStock(p, it.color) : null;
          if (cs !== null) cap = Math.max(1, Math.min(99, cs));
          it.qty = Math.max(1, Math.min(cap, it.qty + d));
        }
      });
      saveCart(items);
      render();
      return;
    }
    if (rm) {
      var k = rm.getAttribute('data-rm');
      saveCart(items.filter(function (it) { return it.key !== k; }));
      render();
    }
  });

  function setErr(field, msg) {
    var wrap = field.closest('.field');
    wrap.classList.add('bad');
    var e = wrap.querySelector('.err');
    if (e && msg) e.textContent = msg;
    field.focus();
  }

  function clearErrs() {
    document.querySelectorAll('.field.bad').forEach(function (f) { f.classList.remove('bad'); });
  }

  function collect() {
    var name = formEl.elements['name'].value.trim();
    var mobile = formEl.elements['mobile'].value.trim().replace(/\s|-/g, '');
    var gov = formEl.elements['governorate'].value;
    var address = formEl.elements['address'].value.trim();
    var notes = formEl.elements['notes'].value.trim();
    clearErrs();

    if (name.length < 3) { setErr(formEl.elements['name'], 'اكتب اسمك بالكامل'); return null; }
    if (!/^01[0125][0-9]{8}$/.test(mobile)) { setErr(formEl.elements['mobile'], 'رقم موبايل مصري صح، مثال 01012345678'); return null; }
    if (!gov) { setErr(formEl.elements['governorate'], 'اختار المحافظة'); return null; }
    if (address.length < 10) { setErr(formEl.elements['address'], 'اكتب العنوان بالتفصيل (الشارع، رقم العمارة، علامة مميزة)'); return null; }

    var items = getCart();
    if (!items.length) { toast('السلة فاضية'); return null; }

    return {
      ref: makeRef(), name: name, mobile: mobile, governorate: gov,
      address: address, notes: notes, items: items,
      subtotal: cartSubtotal(), shipping: STORE.shipping, total: cartTotal()
    };
  }

  function successView(order) {
    var text = orderText(order);
    layoutEl.innerHTML =
      '<div class="panel"><div class="success">' +
        '<div class="tick">✓</div>' +
        '<h2>طلبك وصلنا</h2>' +
        '<p>رقم طلبك: <b style="color:var(--gold)">' + order.ref + '</b></p>' +
        '<p>هيتواصل معاك حد من فريق Fastyle على <b>' + order.mobile + '</b> عشان يأكد المقاس والعنوان قبل الشحن.</p>' +
        '<div class="order-box">' + text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' +
        '<p class="hint-line">الدفع عند الاستلام · الشحن ' + priceText(order.shipping) + ' · الإجمالي ' + priceText(order.total) + '</p>' +
        '<div class="buy-row" style="justify-content:center">' +
          '<a class="btn btn-gold" href="index.html">اتفرج على منتجات تانية</a>' +
          '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waLink(text) + '">ابعت نسخة على واتساب</a>' +
        '</div>' +
      '</div></div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var order = collect();
    if (!order) return;

    var btn = document.getElementById('submitBtn');
    var errBox = document.getElementById('formError');
    errBox.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'بيتبعت…';

    var text = orderText(order);
    var payload = {
      _subject: 'طلب جديد من Fastyle — ' + order.ref,
      _template: 'table',
      _captcha: 'false',
      'رقم الطلب': order.ref,
      'الاسم': order.name,
      'الموبايل': order.mobile,
      'المحافظة': order.governorate,
      'العنوان': order.address,
      'ملاحظات': order.notes || '—',
      'الطلبات': order.items.map(function (it, i) {
        return (i + 1) + ') ' + itemLine(it) + ' — ' + it.qty + ' × ' + money(it.price) + ' = ' + money(it.price * it.qty) + ' ' + STORE.currency;
      }).join('\n'),
      'الإجمالي': money(order.total) + ' ' + STORE.currency + ' (شامل شحن ' + money(order.shipping) + ')',
      name: order.name, phone: order.mobile, governorate: order.governorate,
      address: order.address, notes: order.notes || '-', order: text
    };

    var done = function (ok) {
      btn.disabled = false;
      btn.textContent = 'أكد الطلب';
      if (ok) {
        localStorage.setItem(ORDER_KEY, JSON.stringify(order));
        saveCart([]);
        successView(order);
      } else {
        errBox.style.display = 'block';
        errBox.innerHTML = 'الإرسال على الإيميل مش متاح دلوقتي. <a href="' + waLink(text) + '" target="_blank" rel="noopener" style="color:var(--gold);text-decoration:underline">ابعت الطلب على واتساب من هنا</a> وهنأكده فورًا.';
        window.scrollTo({ top: errBox.offsetTop - 90, behavior: 'smooth' });
      }
    };

    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
    fetch(STORE.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        clearTimeout(timer);
        var ok = String(j.success) === 'true' || j.success === true;
        done(ok);
      })
      .catch(function () { clearTimeout(timer); done(false); });
  });

  var waFallback = document.createElement('p');
  waFallback.className = 'hint-line';
  waFallback.style.cssText = 'margin-top:10px;text-align:center';
  waFallback.innerHTML = 'أو <a href="#" id="waSubmit" style="color:var(--gold);text-decoration:underline">ابعت الطلب على واتساب</a>';
  formEl.appendChild(waFallback);
  waFallback.addEventListener('click', function (e) {
    if (e.target.id !== 'waSubmit') return;
    e.preventDefault();
    var order = collect();
    if (!order) return;
    window.open(waLink(orderText(order)), '_blank');
  });

  // governorates
  var govSel = formEl.elements['governorate'];
  govSel.innerHTML = '<option value="">اختار المحافظة</option>' +
    STORE.governorates.map(function (g) { return '<option value="' + g + '">' + g + '</option>'; }).join('');

  render();
})();
