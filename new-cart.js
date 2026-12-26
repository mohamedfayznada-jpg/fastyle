/* Fastyle — cart page, new preview: English primary, Arabic small underneath */
(function () {
  var FX = window.FX;
  var bi = FX.bi;
  var listEl = document.getElementById('cartList');
  var summaryEl = document.getElementById('summary');
  var layoutEl = document.getElementById('cartLayout');

  function enOf(it) {
    var p = (typeof findAny === 'function') ? findAny(it.id) : null;
    return p ? FX.enName(p) : '';
  }

  function meta(it) {
    var parts = [];
    if (it.size) {
      var latin = /^[A-Za-z0-9 ]+$/.test(it.size);
      parts.push(latin ? bi('Size ' + it.size, 'مقاس ' + it.size) : bi('One size', it.size));
    }
    if (it.color) {
      var en = FX.colorEn(it.color);
      parts.push(en ? bi(en, it.color) : it.color);
    }
    return parts.join(' · ');
  }

  function render() {
    var items = getCart();
    updateCartCount();

    if (!items.length) {
      layoutEl.innerHTML =
        '<div class="panel" style="grid-column:1/-1"><div class="empty-state">' +
        '<img src="logo-header-s.png" alt="Fastyle — Clothing Brand" style="width:150px;height:auto">' +
        '<p>' + bi('Your bag is empty.', 'السلة فاضية لسه.') + '</p>' +
        '<a class="btn btn-gold" href="new.html">' + bi('Shop the drop', 'اتفرج على المنتجات') + '</a>' +
        '</div></div>';
      return;
    }

    listEl.innerHTML = items.map(function (it) {
      return '<div class="cart-item">' +
        '<img src="' + it.image + '" alt="' + it.name + '" width="76" height="76">' +
        '<div>' +
          '<h3>' + (enOf(it) || it.name) + '<small>' + it.name + '</small></h3>' +
          '<div class="meta">' + meta(it) + '</div>' +
          '<div class="qty" style="margin-top:6px">' +
            '<button data-q="-1" data-key="' + it.key + '">−</button>' +
            '<span>' + it.qty + '</span>' +
            '<button data-q="1" data-key="' + it.key + '">+</button>' +
          '</div>' +
          '<button class="rm" data-rm="' + it.key + '">' + bi('Remove', 'شيل من السلة') + '</button>' +
        '</div>' +
        '<div class="line-price">' + money(it.price * it.qty) + ' <small style="color:var(--muted);font-size:10px">' + STORE.currency + '</small></div>' +
      '</div>';
    }).join('');

    var sub = cartSubtotal();
    summaryEl.innerHTML =
      '<div class="row"><span>' + bi('Subtotal', 'الإجمالي الفرعي') + '</span><span>' + priceText(sub) + '</span></div>' +
      '<div class="row"><span>' + bi('Shipping', 'الشحن') + '</span><span>' + bi('By governorate', 'حسب المحافظة') + '</span></div>' +
      '<div class="row total"><span>' + bi('Total before shipping', 'الإجمالي قبل الشحن') + '</span><b>' + priceText(sub) + '</b></div>' +
      '<div class="hint-line" style="margin-top:8px">' + bi('Shipping is set by governorate and shows on the order page once you pick yours. Collected on delivery.',
        'الشحن بيتحدد حسب المحافظة، وبيظهر في صفحة الطلب أول ما تختارها · بيتحصل عند الاستلام.') + '</div>' +
      '<div class="hint-line" style="margin-top:8px">' + bi('Cash on delivery only — you pay the courier.', 'الدفع عند الاستلام — الكاش لمندوب التوصيل.') + '</div>' +
      '<a class="btn btn-gold btn-block" href="new-order.html" style="margin-top:12px">' + bi('Continue to checkout', 'كمّل بيانات الطلب') + '</a>';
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
          var p = findAny(it.id);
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

  render();
})();
