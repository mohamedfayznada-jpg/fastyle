(function () {
  var listEl = document.getElementById('cartList');
  var summaryEl = document.getElementById('summary');
  var layoutEl = document.getElementById('cartLayout');

  function render() {
    var items = getCart();
    updateCartCount();

    if (!items.length) {
      layoutEl.innerHTML =
        '<div class="panel" style="grid-column:1/-1"><div class="empty-state">' +
        '<img src="logo-header-s.png" alt="Fastyle — Clothing Brand" style="width:150px;height:auto">' +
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

    /* توحيد نص الشحن في الفوتر لو الصفحة نسخة قديمة */
  (function () {
    var ps = document.querySelectorAll('.site-footer p, .footer-brand p, footer p');
    for (var i = 0; i < ps.length; i++) {
      var tx = ps[i].textContent || '';
      if (tx.indexOf('٨٠') >= 0 || tx.indexOf('80 ج') >= 0) {
        ps[i].textContent = 'متجر أونلاين · الشحن حسب المحافظة · دفع عند الاستلام';
      }
    }
  })();

  var sub = cartSubtotal();
    summaryEl.innerHTML =
      '<div class="row"><span>الإجمالي الفرعي</span><span>' + priceText(sub) + '</span></div>' +
      '<div class="row"><span>الشحن</span><span>حسب المحافظة</span></div>' +
      '<div class="row total"><span>الإجمالي قبل الشحن</span><b>' + priceText(sub) + '</b></div>' +
      '<div class="hint-line" style="margin-top:8px">الشحن بيتحدد حسب المحافظة، وبيظهر في صفحة الطلب أول ما تختارها · بيتحصل عند الاستلام.</div>' +
      '<div class="hint-line" style="margin-top:8px">الدفع عند الاستلام — الكاش لمندوب التوصيل.</div>' +
      '<a class="btn btn-gold btn-block" href="order.html" style="margin-top:12px">كمّل بيانات الطلب</a>';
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

  render();
})();
