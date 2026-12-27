(function () {
  var form = document.getElementById('trackForm');
  var input = document.getElementById('trackNo');
  var out = document.getElementById('trackResult');

  function norm(s) {
    return (s || '').toUpperCase().replace(/\s+/g, '').replace(/^FY(?=[0-9A-F]{6,})/, 'FY-');
  }

  function badge(status) {
    var st = statusInfo(status);
    return '<span class="status-badge ' + (ORDER_STATUS[status] ? status : 'new') + '">' + st.label + '</span>';
  }

  function timeline(o) {
    if (o.status === 'cancelled') {
      return '<div class="timeline"><div class="tl-step on">' +
        '<div class="dot">✕</div><div><div class="t">الطلب ملغي</div>' +
        '<div class="d">' + fmtDate(o.status_at) + '</div></div></div></div>';
    }
    var cur = statusInfo(o.status).step;
    var labels = {
      new: ['الطلب اتسجل', 'وصلنا طلبك ومستني التأكيد'],
      confirmed: ['اتأكد', 'كلمناك وأكدنا المقاس والعنوان'],
      shipped: ['اتشحن', 'الطلب مع مندوب التوصيل'],
      delivered: ['اتسلّم', 'وصل الطلب ليك — شكرًا ليك']
    };
    return '<div class="timeline">' + ORDER_FLOW.map(function (s, i) {
      var n = i + 1;
      var cls = n < cur ? 'done' : (n === cur ? 'on' : '');
      var when = '';
      if (n === 1) when = fmtDate(o.created_at);
      else if (n === cur) when = fmtDate(o.status_at);
      return '<div class="tl-step ' + cls + '">' +
        '<div class="dot">' + (n < cur ? '✓' : n) + '</div>' +
        '<div><div class="t">' + labels[s][0] + '</div>' +
        '<div class="d">' + (when ? when : labels[s][1]) + '</div></div></div>';
    }).join('') + '</div>';
  }

  function render(o) {
    if (!o || !o.found) {
      out.innerHTML = '<div class="notice" style="border-color:rgba(224,105,63,.5)">مفيش طلب بالرقم ده. اتأكد من الرقم — شكله كده: <b>FY-1A2B3C4D</b>.</div>';
      return;
    }
    var lines = (o.items || []).map(function (it, i) {
      return (i + 1) + ') ' + it.name + (it.size ? ' — مقاس ' + it.size : '') + (it.color ? ' — لون ' + it.color : '') +
        ' — ' + it.qty + ' × ' + money(it.price) + ' = ' + money(it.price * it.qty) + ' ' + STORE.currency;
    }).join('\n');

    out.innerHTML =
      '<div style="border-top:1px solid var(--line);padding-top:14px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<span class="order-no"><b>' + esc(o.order_no) + '</b></span>' + badge(o.status) +
        '</div>' +
        timeline(o) +
        '<div class="kv">' +
          '<span>وقت الطلب</span><b>' + fmtDate(o.created_at) + '</b>' +
          '<span>آخر تحديث</span><b>' + fmtDate(o.status_at) + '</b>' +
          '<span>المحافظة</span><b>' + esc(o.governorate || '—') + '</b>' +
          '<span>طريقة الدفع</span><b>الدفع عند الاستلام (كاش)</b>' +
          '<span>مدة التوصيل</span><b>من ثلاثة إلى خمسة أيام عمل</b>' +
          '<span>الشحن</span><b>' + (o.shipping == null ? 'يتحدد عند التأكيد' : priceText(o.shipping)) + '</b>' +
          '<span>الإجمالي</span><b style="color:var(--gold)">' + priceText(o.total) + (o.shipping == null ? ' + الشحن' : '') + '</b>' +
        '</div>' +
        (o.admin_note ? '<div class="notice"><b>ملاحظة من المتجر:</b> ' + esc(o.admin_note) + '</div>' : '') +
        '<div class="order-box">' + lines.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' +
        '<div class="buy-row" style="justify-content:center">' +
          '<a class="btn btn-ghost" href="' + orderInquiryLink(o.order_no) + '" target="_blank" rel="noopener">استفسار على واتساب</a>' +
        '</div>' +
        '<p class="hint-line" style="margin-top:10px">الدفع عند الاستلام — بتعاين الشحنة الأول. لو رفضت الاستلام، مصاريف الشحن بتتحسب عليك.<br>الحالة بتتحدث من المتجر — ارجع للصفحة دي في أي وقت بنفس رقم الطلب.</p>' +
      '</div>';
  }

  function lookup(no, quiet) {
    var v = norm(no);
    if (!v) { if (!quiet) out.innerHTML = '<div class="notice">اكتب رقم الطلب الأول.</div>'; return; }
    input.value = v;
    if (!quiet) out.innerHTML = '<div class="admin-empty">بندور على الطلب…</div>';
    sbRpc('fastyle_track', { p_order: v }).then(function (o) {
      render(o);
    }).catch(function () {
      out.innerHTML = '<div class="notice" style="border-color:rgba(224,105,63,.5)">حصلت مشكلة في البحث. جرب تاني بعد شوية.</div>';
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    lookup(input.value);
  });

  var pre = new URLSearchParams(location.search).get('no');
  var last = lastOrder();
  if (pre) lookup(pre);
  else if (last && last.order_no) lookup(last.order_no, true);
})();
