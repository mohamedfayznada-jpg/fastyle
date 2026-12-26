/* Fastyle — builds the concept page catalogue from the real store data
   (data-v2.js PRODUCTS + data-w.js WOMEN). No invented products, prices or images. */
(function () {
  var FX = window.FX;

  var COL_HEX = {
    'اسود': '#161616', 'أسود': '#161616', 'ابيض': '#F2EFE9', 'أبيض': '#F2EFE9',
    'بيج': '#D9C9AE', 'رمادي': '#8A8A8A', 'رمادي غامق': '#4A4A4A', 'كحلي': '#1E2A44',
    'زيتي': '#4A5434', 'زتوني': '#4A5434', 'لبني': '#8DB3DC', 'جنزاري': '#4A6A8A',
    'جينزاي': '#4A6A8A', 'جملي': '#A9764A', 'نبيتي': '#5C1B22', 'مينت': '#7FBF9B',
    'منت': '#7FBF9B', 'منت جرين': '#7FBF9B', 'موف': '#8A6A93', 'فضي': '#C9C9C9',
    'ازرق': '#2B5C99', 'أزرق': '#2B5C99', 'أزرق فاتح': '#7FB6E8', 'بينك': '#D98BA6',
    'اخضر': '#2E6B4F', 'أخضر': '#2E6B4F', 'أخضر غامق': '#1E4331', 'برجندي': '#4D1921',
    'برجاندي': '#4D1921', 'اورنج': '#C4703A', 'أصفر': '#D8B93C', 'بني': '#6B4A32',
    'كاروهات': '#6B6B6B', 'كاروهات رمادي': '#8A8A8A', 'اسود * ابيض': '#3A3A3A',
    'أبيض/كريمي': '#EFE9DC', 'أساسي': '#B9B2A6'
  };

  function clean(x) { return FX && FX.clean ? FX.clean(x) : String(x == null ? '' : x).trim(); }
  function list(v) { return Array.isArray(v) ? v.slice() : (v ? [v] : []); }

  /* ---- display-only text normalisation (the data files stay untouched) ---- */
  var SIZE_ORDER = { S: 0, M: 1, L: 2, XL: 3, '2XL': 4, '3XL': 5, '4XL': 6 };

  function latinDigits(v) {
    return String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function (d) {
      return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d));
    });
  }

  function normSizeTokens(v) {
    return v.replace(/X{2,4}L/g, function (m) { return (m.length - 1) + 'XL'; });
  }

  function sizeRange(a, b) {
    var ia = SIZE_ORDER[a], ib = SIZE_ORDER[b];
    if (ia === undefined || ib === undefined) return a + '–' + b;
    return ia <= ib ? (a + '–' + b) : (b + '–' + a);
  }

  function fixDesc(v) {
    var t = normSizeTokens(latinDigits(v));
    t = t.replace(/(^|[^A-Za-z0-9\u0600-\u06FF])((?:[0-9]X{0,2}L|XL|L|M|S))\s*[–—-]\s*((?:[0-9]X{0,2}L|XL|L|M|S))(?!\w|[\u0600-\u06FF])/g,
      function (m, pre, a, b) { return pre + sizeRange(a, b); });
    return t;
  }

  function badgeOf(p) {
    if (p.unavailable || p.stock === 0) return { tag: 'غير متاح', hot: false };
    if (typeof STORE !== 'undefined' && STORE.pinFirst && String(STORE.pinFirst) === String(p.id)) return { tag: 'الأكثر طلبًا', hot: true };
    if (typeof p.stock === 'number' && p.stock > 0 && p.stock <= 3) return { tag: 'كمية محدودة', hot: true };
    return { tag: '', hot: false };
  }

  function weightRange(p) {
    var mn = null, mx = null;
    if (p.weight) {
      Object.keys(p.weight).forEach(function (k) {
        var r = p.weight[k];
        if (r && r.length === 2) {
          if (r[0] != null) mn = (mn == null) ? r[0] : Math.min(mn, r[0]);
          if (r[1] != null) mx = (mx == null) ? r[1] : Math.max(mx, r[1]);
        }
      });
    }
    if (p.fit && p.fit.maxKg != null) {
      if (p.fit.minKg != null) mn = (mn == null) ? p.fit.minKg : Math.min(mn, p.fit.minKg);
      mx = (mx == null) ? p.fit.maxKg : Math.max(mx, p.fit.maxKg);
    }
    return [mn == null ? 45 : mn, mx == null ? 130 : mx];
  }

  var ALL = (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []).concat(typeof WOMEN !== 'undefined' ? WOMEN : []);

  window.FASTYLE_CATALOG = ALL.map(function (p) {
    var sizes = list(p.sizes).map(clean).filter(Boolean);
    if (!sizes.length) sizes = ['ون سايز'];

    var ci = p.colorImages || {};
    var colors = list(p.colors).map(clean).filter(Boolean).map(function (c) {
      var im = ci[c];
      if (Array.isArray(im)) im = im[0];
      return { n: c, h: COL_HEX[c] || '#B9B2A6', img: im || p.image };
    });
    if (!colors.length) colors = [{ n: 'أساسي', h: '#B9B2A6', img: p.image }];

    var wr = weightRange(p);
    var b = badgeOf(p);

    return {
      id: String(p.id),
      code: String(p.code || p.id),
      section: p.section,
      cat: p.category,
      name: p.name,
      price: Number(p.price) || 0,
      stock: p.stock,
      desc: fixDesc(p.desc || p.material || ''),
      sizes: sizes,
      colors: colors,
      tag: b.tag,
      hot: b.hot,
      minW: wr[0],
      maxW: wr[1],
      weight: p.weight || null,
      fit: p.fit || null,
      src: p.src || 'angazny',
      unavailable: !!p.unavailable
    };
  });
})();
