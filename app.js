/* Fastyle — shared store logic: cart, formatting, whatsapp */
const CART_KEY = 'fastyle_cart_v1';
const ORDER_KEY = 'fastyle_last_order_v1';

function money(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function priceText(n) {
  return money(n) + ' ' + STORE.currency;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function findProduct(id) {
  return PRODUCTS.filter(function (p) { return String(p.id) === String(id); })[0] || null;
}

function findAny(id) {
  var p = findProduct(id);
  if (p) return p;
  if (typeof WOMEN !== 'undefined' && WOMEN.length) {
    p = WOMEN.filter(function (w) { return String(w.id) === String(id); })[0];
  }
  return p || null;
}

function getCart() {
  try {
    var raw = localStorage.getItem(CART_KEY);
    var arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function cartCount() {
  return getCart().reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
}

function cartSubtotal() {
  return getCart().reduce(function (s, i) { return s + (Number(i.price) || 0) * (Number(i.qty) || 0); }, 0);
}

function cartTotal() {
  return getCart().length ? cartSubtotal() : 0;
}

function updateCartCount() {
  var n = cartCount();
  document.querySelectorAll('[data-cart-count]').forEach(function (el) {
    el.textContent = n;
    el.classList.toggle('empty', n === 0);
  });
}

function colorStock(p, color) {
  if (p && p.colorStock && Object.prototype.hasOwnProperty.call(p.colorStock, color)) {
    return p.colorStock[color];
  }
  return null;
}

function comboOut(p, color, size) {
  if (!p || !p.out || !p.out.length) return false;
  return p.out.some(function (c) { return c[0] === color && c[1] === size; });
}

function isAvailable(p) {
  if (!p) return false;
  if (p.unavailable) return false;
  if (p.stock === 0) return false;
  return true;
}

function addToCart(item) {
  var items = getCart();
  var key = item.id + '|' + item.size + '|' + item.color;
  var found = items.filter(function (i) { return i.key === key; })[0];
  if (found) {
    found.qty = Math.min(99, found.qty + item.qty);
  } else {
    var srcP = findAny(item.id);
    items.push({
      key: key, id: item.id, name: item.name, price: item.price,
      size: item.size, color: item.color, image: item.image, qty: item.qty,
      src: item.src || (srcP && srcP.src) || 'angazny'
    });
  }
  saveCart(items);
  toast('اتضاف للسلة ✓');
}

function toast(msg) {
  var t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._tm);
  t._tm = setTimeout(function () { t.classList.remove('show'); }, 2200);
}

function itemLine(it) {
  var parts = [it.name];
  if (it.size) parts.push('مقاس ' + it.size);
  if (it.color) parts.push('لون ' + it.color);
  return parts.join(' — ');
}

function orderText(order) {
  var lines = [];
  lines.push('طلب جديد من متجر Fastyle');
  lines.push('');
  lines.push('الاسم: ' + order.name);
  lines.push('الموبايل: ' + order.mobile);
  lines.push('المحافظة: ' + order.governorate);
  lines.push('العنوان: ' + order.address);
  if (order.notes) lines.push('ملاحظات: ' + order.notes);
  lines.push('');
  lines.push('الأصناف:');
  order.items.forEach(function (it, i) {
    lines.push((i + 1) + ') ' + itemLine(it) + ' — ' + it.qty + ' × ' + money(it.price) + ' = ' + money(it.price * it.qty) + ' ' + STORE.currency);
  });
  lines.push('');
  if (order.shipping != null) lines.push('الشحن: ' + money(order.shipping) + ' ' + STORE.currency);
  else lines.push('الشحن: ٨٠ ج.م لكل المحافظات');
  lines.push('الإجمالي: ' + money(order.total) + ' ' + STORE.currency + ' (الدفع عند الاستلام)');
  if (order.ref) lines.push('رقم الطلب: ' + order.ref);
  return lines.join('\n');
}

function waLink(text) {
  return 'https://wa.me/' + STORE.whatsapp + '?text=' + encodeURIComponent(text);
}

function makeRef() {
  return 'FY-' + Date.now().toString(36).toUpperCase().slice(-6);
}

function initHeader() {
  updateCartCount();
  var path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach(function (a) {
    var href = (a.getAttribute('href') || '').split('/').pop();
    if (href && href === path) a.classList.add('active');
  });
}

document.addEventListener('DOMContentLoaded', initHeader);

/* ================= الأوردرات (Supabase) ================= */
var FastyleOrders = {
  url: 'https://vfxuclytapxjgxgbnprp.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmeHVjbHl0YXB4amd4Z2JucHJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNTc2MTksImV4cCI6MjExMjkzMzYxOX0.-SsH_4FMtJLxJyNelH_sb-aXKhT53pbk8PrWH3Ood5c'
};

function sbRpc(fn, body) {
  return fetch(FastyleOrders.url + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: {
      'apikey': FastyleOrders.key,
      'Authorization': 'Bearer ' + FastyleOrders.key,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body || {})
  }).then(function (r) {
    return r.text().then(function (t) {
      var d = {};
      try { d = t ? JSON.parse(t) : {}; } catch (e) { d = {}; }
      if (!r.ok) {
        var err = new Error(d.message || ('http_' + r.status));
        err.code = d.message || ('http_' + r.status);
        throw err;
      }
      return d;
    });
  });
}

var ORDER_STATUS = {
  new:       { label: 'جديد — مستني التأكيد', short: 'جديد', step: 1 },
  confirmed: { label: 'اتأكد — جاري التجهيز', short: 'اتأكد', step: 2 },
  shipped:   { label: 'اتشحن — في الطريق ليك', short: 'اتشحن', step: 3 },
  delivered: { label: 'اتسلّم', short: 'اتسلّم', step: 4 },
  cancelled: { label: 'ملغي', short: 'ملغي', step: 0 }
};

var ORDER_FLOW = ['new', 'confirmed', 'shipped', 'delivered'];

function statusInfo(s) { return ORDER_STATUS[s] || ORDER_STATUS.new; }

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ar-EG', {
      timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric',
      hour: 'numeric', minute: '2-digit'
    });
  } catch (e) { return String(iso); }
}

function orderErrorMessage(code) {
  var m = {
    bad_name: 'اكتب الاسم بالكامل (٣ حروف على الأقل)',
    bad_mobile: 'رقم الموبايل مش صح — اكتبه بالشكل 01xxxxxxxxx',
    bad_mobile2: 'الموبايل التاني مش صح — سيبه فاضي أو اكتبه صح',
    bad_governorate: 'اختار المحافظة',
    bad_city: 'اكتب المدينة أو المنطقة',
    bad_street: 'اكتب الشارع ورقم العمارة (٥ حروف على الأقل)',
    bad_items: 'الطلب فاضي أو فيه مشكلة في المنتجات',
    rate_limit: 'وصلنا طلبات كتير من الرقم ده دلوقتي — استنى ربع ساعة أو كلمنا على واتساب',
    denied: 'الكود مش صح'
  };
  return m[code] || 'حصلت مشكلة وإحنا بنسجل الطلب. جرب تاني أو كلمنا على واتساب.';
}

function orderQtyText(items) {
  return items.reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0);
}

function orderInquiryLink(orderNo) {
  return 'https://wa.me/' + STORE.whatsapp + '?text=' +
    encodeURIComponent('استفسار عن طلب رقم ' + orderNo);
}

function saveLastOrder(o) {
  try { localStorage.setItem('fastyle_last_order_v2', JSON.stringify(o)); } catch (e) {}
}

function lastOrder() {
  try {
    var raw = localStorage.getItem('fastyle_last_order_v2');
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
