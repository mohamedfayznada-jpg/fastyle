/* Fastyle — home: category chips + product grid */
(function () {
  var grid = document.getElementById('grid');
  var chips = document.getElementById('chips');
  var state = { cat: 'الكل' };

  function cats() {
    var seen = {};
    var out = ['الكل'];
    PRODUCTS.forEach(function (p) {
      if (!seen[p.category]) { seen[p.category] = 1; out.push(p.category); }
    });
    return out;
  }

  function badge(p) {
    if (p.highlight) return '<span class="badge low">الأهلي</span>';
    if (!isAvailable(p)) return '<span class="badge out">غير متاح حاليًا</span>';
    if (p.stock !== null && p.stock <= 35) return '<span class="badge low">كمية محدودة</span>';
    return '';
  }

  function card(p) {
    var out = !isAvailable(p);
    var btn = out
      ? '<button class="card-add" disabled>غير متاح</button>'
      : '<button class="card-add" data-add="' + p.id + '">أضف للسلة</button>';
    return '' +
      '<article class="card' + (out ? ' is-out' : '') + '">' +
        '<a class="card-media" href="product.html?id=' + p.id + '">' +
          '<img src="' + p.image + '" alt="' + p.name + '" loading="lazy" width="600" height="600">' +
          badge(p) +
        '</a>' +
        '<div class="card-body">' +
          '<span class="card-cat">' + p.category + '</span>' +
          '<h3 class="card-name"><a href="product.html?id=' + p.id + '">' + p.name + '</a></h3>' +
          '<div class="card-foot">' +
            '<span class="price">' + money(p.price) + ' <small>' + STORE.currency + '</small></span>' +
            btn +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function featured() {
    var host = document.getElementById('featured');
    if (!host || !STORE.heroId) return;
    var p = findProduct(STORE.heroId);
    if (!p || !isAvailable(p)) { host.style.display = 'none'; return; }
    host.innerHTML = '<div class="feature">' +
        '<div class="feature-media">' +
          '<img src="' + p.image + '" alt="' + p.name + '" width="900" height="900">' +
          '<span class="badge low">الأكثر طلبًا</span>' +
        '</div>' +
        '<div class="feature-body">' +
          '<span class="feature-kicker">' + p.category + ' · الأكثر طلبًا</span>' +
          '<h2>' + p.name + '</h2>' +
          '<div class="f-price">' + money(p.price) + ' <small>' + STORE.currency + '</small></div>' +
          '<p>' + p.desc + '</p>' +
          '<a class="btn btn-gold" href="product.html?id=' + p.id + '">اطلب دلوقتي</a>' +
        '</div>' +
      '</div>';
  }

  function renderChips() {
    chips.innerHTML = cats().map(function (c) {
      return '<button class="chip' + (c === state.cat ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>';
    }).join('');
  }

  function render() {
    var list = PRODUCTS.filter(function (p) { return state.cat === 'الكل' || p.category === state.cat; });
    if (STORE.pinFirst) {
      list = list.slice().sort(function (a, b) {
        return (String(b.id) === String(STORE.pinFirst)) - (String(a.id) === String(STORE.pinFirst));
      });
    }
    grid.innerHTML = list.map(card).join('');
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderChips();
    render();
  });

  grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (!b) return;
    var p = findProduct(b.getAttribute('data-add'));
    if (!p || !isAvailable(p)) return;
    var size = p.sizes.length === 1 ? p.sizes[0] : p.sizes[0];
    var color = p.colors.length === 1 ? p.colors[0] : p.colors.filter(function (c) { return colorStock(p, c) !== 0; })[0];
    if (p.sizes.length > 1 || p.colors.length > 1) {
      location.href = 'product.html?id=' + p.id;
      return;
    }
    addToCart({ id: p.id, name: p.name, price: p.price, size: size, color: color, image: p.image, qty: 1 });
  });

  renderChips();
  featured();
  render();
})();
