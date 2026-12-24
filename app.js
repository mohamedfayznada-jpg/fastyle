/* Fastyle — shared store logic: cart, formatting, whatsapp */
const CART_KEY = 'fastyle_cart_v1';
const ORDER_KEY = 'fastyle_last_order_v1';

function money(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function priceText(n) {
  return money(n) + ' ' + STORE.currency;
}

function findProduct(id) {
  return PRODUCTS.filter(function (p) { return String(p.id) === String(id); })[0] || null;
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
  return getCart().length ? cartSubtotal() + STORE.shipping : 0;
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
    items.push({
      key: key, id: item.id, name: item.name, price: item.price,
      size: item.size, color: item.color, image: item.image, qty: item.qty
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
  lines.push('الشحن: ' + money(STORE.shipping) + ' ' + STORE.currency);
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
