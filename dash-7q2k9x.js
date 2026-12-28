(function () {
  var KS = 'fastyle_admin_k';
  var gate = document.getElementById('gate');
  var app = document.getElementById('app');
  var listEl = document.getElementById('list');
  var tabsEl = document.getElementById('tabs');
  var stampEl = document.getElementById('stamp');
  var logoutBtn = document.getElementById('logoutBtn');
  var orders = [];
  var filter = 'all';

  function key() { return sessionStorage.getItem(KS) || ''; }

  function showGate(msg) {
    gate.style.display = 'block';
    app.style.display = 'none';
    logoutBtn.style.display = 'none';
    if (msg) {
      var e = document.getElementById('gateErr');
      e.textContent = msg;
      e.style.display = 'block';
    }
  }

  function showApp() {
    gate.style.display = 'none';
    app.style.display = 'block';
    logoutBtn.style.display = '';
  }


  function fmtStamp(d) {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      }).formatToParts(d);
      var g = {};
      parts.forEach(function (x) { g[x.type] = x.value; });
      var h = parseInt(g.hour, 10) % 24;
      var ampm = h < 12 ? 'ص' : 'م';
      var h12 = h % 12; if (h12 === 0) h12 = 12;
      return g.day + '/' + g.month + '/' + g.year + ' · ' + h12 + ':' + g.minute + ':' + g.second + ' ' + ampm;
    } catch (e) {
      return String(d);
    }
  }

  function load() {
    var k = key();
    if (!k) { showGate(); return; }
    listEl.innerHTML = '<div class="admin-empty">بنجيب الأوردرات…</div>';
    sbRpc('fastyle_admin_list', { p_key: k }).then(function (d) {
      orders = d.orders || [];
      showApp();
      stampEl.textContent = 'آخر تحديث ' + fmtStamp(new Date());
      render();
    }).catch(function (err) {
      if (err.code === 'denied') { sessionStorage.removeItem(KS); showGate('الكود مش صح.'); }
      else listEl.innerHTML = '<div class="admin-empty">مشكلة في التحميل — جرب تحديث.</div>';
    });
  }

  function counts() {
    var c = { all: orders.length, new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    orders.forEach(function (o) { if (c[o.status] !== undefined) c[o.status]++; });
    return c;
  }

  function render() {
    var c = counts();
    var tabs = [['all', 'الكل'], ['new', 'جديد'], ['confirmed', 'اتأكد'], ['shipped', 'اتشحن'], ['delivered', 'اتسلّم'], ['cancelled', 'ملغي']];
    tabsEl.innerHTML = tabs.map(function (t) {
      return '<button data-f="' + t[0] + '" class="' + (filter === t[0] ? 'on' : '') + '">' + t[1] + ' (' + c[t[0]] + ')</button>';
    }).join('');

    var rows = orders.filter(function (o) { return filter === 'all' || o.status === filter; });
    if (!rows.length) { listEl.innerHTML = '<div class="admin-empty">مفيش أوردرات في القسم ده.</div>'; return; }

    listEl.innerHTML = rows.map(function (o) {
      var st = statusInfo(o.status);
      var lines = (o.items || []).map(function (it) {
        return (it.code ? '[' + esc(it.code) + '] ' : '') + esc(it.name) + (it.size ? ' · ' + esc(it.size) : '') + (it.color ? ' · ' + esc(it.color) : '') + ' × ' + Number(it.qty || 1) + ' — ' + money(it.price * it.qty);
      }).join('<br>');
      var acts = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(function (s) {
        return '<button data-no="' + esc(o.order_no) + '" data-s="' + s + '" class="' + (o.status === s ? 'cur' : '') + '">' + statusInfo(s).short + '</button>';
      }).join('');
      return '<div class="acard">' +
        '<div class="top"><span class="no">' + esc(o.order_no) + '</span>' +
          '<span class="status-badge ' + esc(o.status) + '">' + st.label + '</span></div>' +
        '<div class="when">' + fmtDate(o.created_at) + (o.status !== 'new' ? ' · آخر تحديث ' + fmtDate(o.status_at) : '') + '</div>' +
        '<div class="who"><b>' + esc(o.customer_name) + '</b> · <a href="tel:' + esc(o.mobile) + '" dir="ltr" style="color:var(--gold)">' + esc(o.mobile) + '</a>' +
          (o.mobile2 ? ' · <a href="tel:' + esc(o.mobile2) + '" dir="ltr" style="color:var(--muted)">' + esc(o.mobile2) + '</a>' : '') + '</div>' +
        '<div class="addr">' + esc(o.governorate) + ' — ' + esc(o.city) + '<br>' + esc(o.street) + (o.landmark ? '<br>علامة: ' + esc(o.landmark) : '') + '</div>' +
        '<div class="lines">' + lines + '</div>' +
        '<div class="lines">الإجمالي <b style="color:var(--gold)">' + priceText(o.total) + '</b> (شحن ' + money(o.shipping) + ') · دفع عند الاستلام</div>' +
        (o.notes ? '<div class="lines">ملاحظات العميل: ' + esc(o.notes) + '</div>' : '') +
        (o.admin_note ? '<div class="lines">ملاحظة داخلية: ' + esc(o.admin_note) + '</div>' : '') +
        '<div class="acts">' + acts +
          '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/2' + encodeURIComponent(String(o.mobile).replace(/^0/, '')) + '?text=' + encodeURIComponent('Fastyle — بخصوص طلبك ' + o.order_no) + '">واتساب العميل</a>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]');
    if (!b) return;
    filter = b.getAttribute('data-f');
    render();
  });

  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-s]');
    if (!b) return;
    var no = b.getAttribute('data-no');
    var s = b.getAttribute('data-s');
    b.disabled = true;
    sbRpc('fastyle_admin_set_status', { p_key: key(), p_order: no, p_status: s }).then(function () {
      orders.forEach(function (o) {
        if (o.order_no === no) { o.status = s; o.status_at = new Date().toISOString(); }
      });
      render();
    }).catch(function (err) {
      b.disabled = false;
      alert(err.code === 'denied' ? 'الكود مش صح' : 'مشكلة في التحديث — جرب تاني');
    });
  });

  document.getElementById('gateForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = document.getElementById('k').value.trim();
    if (!v) return;
    sessionStorage.setItem(KS, v);
    document.getElementById('gateErr').style.display = 'none';
    load();
  });

  document.getElementById('reloadBtn').addEventListener('click', load);

  logoutBtn.addEventListener('click', function (e) {
    e.preventDefault();
    sessionStorage.removeItem(KS);
    orders = [];
    showGate();
    document.getElementById('k').value = '';
  });

  load();
})();
