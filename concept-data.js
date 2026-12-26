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


  var THUMB = {"00015-05.webp": "00015-05 (4).webp", "0008-01.webp": "0008-01 (4).webp", "0026-01.webp": "0026-01 (4).webp", "00303-07.webp": "00303-07 (2).webp", "0057-02.webp": "0057-02 (2).webp", "006-02.webp": "006-02 (2).webp", "010-02.webp": "010-02 (2).webp", "01000-02.webp": "01000-02 (2).webp", "0121-02.webp": "0121-02 (2).webp", "017-01.webp": "017-01 (2).webp", "019-02.webp": "019-02 (2).webp", "0190-01.webp": "0190-01 (2).webp", "0200-01.webp": "0200-01 (2).webp", "0201-01.webp": "0201-01 (2).webp", "0206-02.webp": "0206-02 (2).webp", "023-01.webp": "023-01 (2).webp", "025-01.webp": "025-01 (2).webp", "044-01.webp": "044-01 (2).webp", "0733-01.webp": "0733-01 (2).webp", "0800-01.webp": "0800-01 (2).webp", "083-01.webp": "083-01 (2).webp", "0900-02.webp": "0900-02 (2).webp", "092-02.webp": "092-02 (2).webp", "1019-01.webp": "1019-01 (2).webp", "1024-06.webp": "1024-06 (2).webp", "1055-01.webp": "1055-01 (2).webp", "1066-01.webp": "1066-01 (2).webp", "1118-01.webp": "1118-01 (2).webp", "1120-01.webp": "1120-01 (2).webp", "119-01.webp": "119-01 (2).webp", "1209-01.webp": "1209-01 (2).webp", "12145-02.webp": "12145-02 (2).webp", "1355-02.webp": "1355-02 (2).webp", "1444-01.webp": "1444-01 (2).webp", "1702-01.webp": "1702-01 (2).webp", "2011-01.webp": "2011-01 (2).webp", "2019-03.webp": "2019-03 (2).webp", "2026-01.webp": "2026-01 (2).webp", "22012-01.webp": "22012-01 (2).webp", "222-01.webp": "222-01 (2).webp", "234-01.webp": "234-01 (2).webp", "235-01.webp": "235-01 (2).webp", "236-02.webp": "236-02 (2).webp", "2662-c-labani.webp": "2662-c-labani (2).webp", "2687-c-beige.webp": "2687-c-beige (2).webp", "2687-c-mint.webp": "2687-c-mint (2).webp", "2687-c-ramadi.webp": "2687-c-ramadi (2).webp", "2747-c-kohli.webp": "2747-c-kohli (2).webp", "2747-c-ramadi.webp": "2747-c-ramadi (2).webp", "2759-c-abyad.webp": "2759-c-abyad (2).webp", "2759-c-azraq.webp": "2759-c-azraq (2).webp", "2790-g1.webp": "2790-g1 (2).webp", "2820-c-abyad.webp": "2820-c-abyad (2).webp", "2820-c-beige.webp": "2820-c-beige (2).webp", "2820-c-kohli.webp": "2820-c-kohli (2).webp", "2820-c-mint.webp": "2820-c-mint (2).webp", "2820-c-ramadi.webp": "2820-c-ramadi (2).webp", "2820-c-zayti.webp": "2820-c-zayti (2).webp", "2830-c-bonni.webp": "2830-c-bonni (2).webp", "2830-c-ramadi.webp": "2830-c-ramadi (2).webp", "2837-c-mint.webp": "2837-c-mint (2).webp", "2849-c-beige.webp": "2849-c-beige (2).webp", "2849-c-labani.webp": "2849-c-labani (2).webp", "2849-c-mint.webp": "2849-c-mint (2).webp", "2849-c-ramadi.webp": "2849-c-ramadi (2).webp", "2878-c-aswad.webp": "2878-c-aswad (2).webp", "2878-c-borgandi.webp": "2878-c-borgandi (2).webp", "2884-c-abyad.webp": "2884-c-abyad (2).webp", "2884-c-aswad.webp": "2884-c-aswad (2).webp", "2884-c-beige.webp": "2884-c-beige (2).webp", "2884-c-labani.webp": "2884-c-labani (2).webp", "2884-c-zayti.webp": "2884-c-zayti (2).webp", "2884-color2.webp": "2884-color2 (2).webp", "2904-c-aswad.webp": "2904-c-aswad (2).webp", "2904-c-ramadi.webp": "2904-c-ramadi (2).webp", "2904-c-zayti.webp": "2904-c-zayti (2).webp", "2951-c-beige.webp": "2951-c-beige (2).webp", "2951-c-mint.webp": "2951-c-mint (2).webp", "2951-c-ramadi.webp": "2951-c-ramadi (2).webp", "2968-c-akhdar.webp": "2968-c-akhdar (2).webp", "2968-c-asfar.webp": "2968-c-asfar (2).webp", "2968-c-c.webp": "2968-c-c (2).webp", "2971-c-orange.webp": "2971-c-orange (2).webp", "2971-c-ramadi.webp": "2971-c-ramadi (2).webp", "2988-c-aswad.webp": "2988-c-aswad (2).webp", "2988-c-gamli.webp": "2988-c-gamli (2).webp", "2988-c-kohli.webp": "2988-c-kohli (2).webp", "2988-c-ramadi.webp": "2988-c-ramadi (2).webp", "2988.webp": "2988 (2).webp", "2997.webp": "2997 (2).webp", "2998.webp": "2998 (2).webp", "3003.webp": "3003 (2).webp", "3015-01.webp": "3015-01 (2).webp", "3018-c-aswad.webp": "3018-c-aswad (2).webp", "3018-c-beige.webp": "3018-c-beige (2).webp", "3018-c-gamli.webp": "3018-c-gamli (2).webp", "3018-c-labani.webp": "3018-c-labani (2).webp", "3018-c-ramadi.webp": "3018-c-ramadi (2).webp", "3019-c-aswad.webp": "3019-c-aswad (2).webp", "3020-c-abyad.webp": "3020-c-abyad (2).webp", "3020-c-aswad.webp": "3020-c-aswad (3).webp", "3020-c-beige.webp": "3020-c-beige (3).webp", "3020-c-borgandi.webp": "3020-c-borgandi (3).webp", "3020-c-kohli.webp": "3020-c-kohli (3).webp", "3031-c-ramadi.webp": "3031-c-ramadi (3).webp", "3031-g1.webp": "3031-g1 (3).webp", "3033-color2.webp": "3033-color2 (3).webp", "3040-c-beige.webp": "3040-c-beige (3).webp", "3040-c-labani.webp": "3040-c-labani (3).webp", "3040-c-mauve.webp": "3040-c-mauve (3).webp", "3040-c-zayti.webp": "3040-c-zayti (3).webp", "3040.webp": "3040 (3).webp", "3041-c-aswad.webp": "3041-c-aswad (3).webp", "3041-c-gamli.webp": "3041-c-gamli (3).webp", "3041-c-kohli.webp": "3041-c-kohli (3).webp", "3041-c-nabeti.webp": "3041-c-nabeti (3).webp", "3041-c-ramadi.webp": "3041-c-ramadi (3).webp", "3041-c-zayti.webp": "3041-c-zayti (3).webp", "3050-c-abyad.webp": "3050-c-abyad (3).webp", "3050-c-aswad.webp": "3050-c-aswad (3).webp", "3050-c-mint.webp": "3050-c-mint (3).webp", "3050-c-ramadi.webp": "3050-c-ramadi (3).webp", "3050-c-zayti.webp": "3050-c-zayti (3).webp", "3050.webp": "3050 (3).webp", "3051-c-aswad.webp": "3051-c-aswad (3).webp", "3051-c-gamli.webp": "3051-c-gamli (3).webp", "3051-c-labani.webp": "3051-c-labani (3).webp", "3051-c-nabeti.webp": "3051-c-nabeti (3).webp", "3051-c-zayti.webp": "3051-c-zayti (3).webp", "3051.webp": "3051 (3).webp", "3057-c-abyad.webp": "3057-c-abyad (3).webp", "3057-c-aswad.webp": "3057-c-aswad (3).webp", "3057-c-beige.webp": "3057-c-beige (3).webp", "3057-c-labani.webp": "3057-c-labani (3).webp", "3057-c-ramadi.webp": "3057-c-ramadi (3).webp", "3057.webp": "3057 (3).webp", "3058-c-aswad.webp": "3058-c-aswad (3).webp", "3058-c-beige.webp": "3058-c-beige (3).webp", "3058-c-labani.webp": "3058-c-labani (3).webp", "3058-c-mint.webp": "3058-c-mint (3).webp", "3058-c-pink.webp": "3058-c-pink (3).webp", "3058-c-ramadi.webp": "3058-c-ramadi (3).webp", "3065-c-azraq.webp": "3065-c-azraq (3).webp", "3065-c-ramadi.webp": "3065-c-ramadi (3).webp", "3066-c-aswad.webp": "3066-c-aswad (3).webp", "3066-c-kohli.webp": "3066-c-kohli (3).webp", "3066-c-zayti.webp": "3066-c-zayti (3).webp", "3071-c-aswad.webp": "3071-c-aswad (3).webp", "3071-c-ramadi.webp": "3071-c-ramadi (3).webp", "3071-c-zayti.webp": "3071-c-zayti (3).webp", "31-05.webp": "31-05 (3).webp", "310-05.webp": "310-05 (3).webp", "3119-c-aswad.webp": "3119-c-aswad (3).webp", "3119-c-beige.webp": "3119-c-beige (3).webp", "3119-c-ramadi.webp": "3119-c-ramadi (3).webp", "3120-c-abyad.webp": "3120-c-abyad (3).webp", "3120-c-aswad.webp": "3120-c-aswad (3).webp", "3120-c-azraq.webp": "3120-c-azraq (3).webp", "3120-c-beige.webp": "3120-c-beige (3).webp", "3120-c-ramadi.webp": "3120-c-ramadi (3).webp", "3122-c-fadi.webp": "3122-c-fadi (3).webp", "3122-g2.webp": "3122-g2 (3).webp", "3126-c-aswad.webp": "3126-c-aswad (3).webp", "3126-c-ramadi-ghame2.webp": "3126-c-ramadi-ghame2 (3).webp", "3126-c-zayti.webp": "3126-c-zayti (3).webp", "3135-c-abyad.webp": "3135-c-abyad (3).webp", "3135-c-aswad.webp": "3135-c-aswad (3).webp", "3135-c-zayti.webp": "3135-c-zayti (3).webp", "3135.webp": "3135 (3).webp", "3137-c-aswad.webp": "3137-c-aswad (3).webp", "3137-c-ramadi.webp": "3137-c-ramadi (3).webp", "3138-c-ramadi-ghame2.webp": "3138-c-ramadi-ghame2 (3).webp", "3138.webp": "3138 (3).webp", "3139-c-aswad.webp": "3139-c-aswad (3).webp", "3139-c-zayti.webp": "3139-c-zayti (3).webp", "3535-01.webp": "3535-01 (3).webp", "4040-02.webp": "4040-02 (3).webp", "4045-01.webp": "4045-01 (3).webp", "4060-01.webp": "4060-01 (3).webp", "4064-01.webp": "4064-01 (3).webp", "4111-06.webp": "4111-06 (3).webp", "438-03.webp": "438-03 (3).webp", "5006-03.webp": "5006-03 (3).webp", "501-01.webp": "501-01 (3).webp", "530-01.webp": "530-01 (3).webp", "544-01.webp": "544-01 (3).webp", "546-02.webp": "546-02 (3).webp", "554-01.webp": "554-01 (3).webp", "569-03.webp": "569-03 (3).webp", "577-01.webp": "577-01 (3).webp", "593-02.webp": "593-02 (3).webp", "6000-03.webp": "6000-03 (3).webp", "7005-01.webp": "7005-01 (3).webp", "708-01.webp": "708-01 (3).webp", "710-01.webp": "710-01 (3).webp", "721-02.webp": "721-02 (3).webp", "731-01.webp": "731-01 (3).webp", "735-01.webp": "735-01 (3).webp", "738-01.webp": "738-01 (3).webp", "744-02.webp": "744-02 (3).webp", "745-01.webp": "745-01 (3).webp", "750-03.webp": "750-03 (3).webp", "754-01.webp": "754-01 (3).webp", "755-01.webp": "755-01 (3).webp", "803-01.webp": "803-01 (3).webp", "8086-01.webp": "8086-01 (3).webp", "904-02.webp": "904-02 (3).webp", "99-01.webp": "99-01 (3).webp", "fs-w01-1.webp": "fs-w01-1 (3).webp", "fs-w02-1.webp": "fs-w02-1 (3).webp", "fs-w03-1.webp": "fs-w03-1 (3).webp", "fs-w05-1.webp": "fs-w05-1 (3).webp", "fs-w06-1.webp": "fs-w06-1 (3).webp", "fs-w07-1.webp": "fs-w07-1 (3).webp", "fs-w08-1.webp": "fs-w08-1 (3).webp", "fs-w09-1.webp": "fs-w09-1 (3).webp", "fs-w10-1.webp": "fs-w10-1 (3).webp", "fs-w11-1.webp": "fs-w11-1 (3).webp", "fs-w12-1.webp": "fs-w12-1 (3).webp", "fs-w13-1.webp": "fs-w13-1 (3).webp", "p2662.webp": "p2662 (3).webp", "p2687.webp": "p2687 (3).webp", "p2747.webp": "p2747 (3).webp", "p2759.webp": "p2759 (3).webp", "p2791.webp": "p2791 (3).webp", "p2820.webp": "p2820 (3).webp", "p2830.webp": "p2830 (3).webp", "p2837.webp": "p2837 (3).webp", "p2849.webp": "p2849 (3).webp", "p2858.webp": "p2858 (3).webp", "p2859.webp": "p2859 (3).webp", "p2878.webp": "p2878 (3).webp", "p2904.webp": "p2904 (3).webp", "p2951.webp": "p2951 (3).webp", "p2968.webp": "p2968 (3).webp", "p2971.webp": "p2971 (3).webp", "p2986.webp": "p2986 (3).webp", "p2987.webp": "p2987 (3).webp", "p2989.webp": "p2989 (3).webp", "p2990.webp": "p2990 (3).webp", "p3018.webp": "p3018 (3).webp", "p3019.webp": "p3019 (3).webp", "p3020.webp": "p3020 (3).webp", "p3041.webp": "p3041 (3).webp", "p3049.webp": "p3049 (3).webp", "p3058.webp": "p3058 (3).webp", "p3065.webp": "p3065 (3).webp", "p3066.webp": "p3066 (3).webp", "p3071.webp": "p3071 (3).webp", "p3119.webp": "p3119 (3).webp", "p3120.webp": "p3120 (3).webp", "p3126.webp": "p3126 (3).webp", "p3133.webp": "p3133 (3).webp", "p3134.webp": "p3134 (3).webp", "p3137.webp": "p3137 (3).webp", "p3139.webp": "p3139 (3).webp"};
  function thumbOf(src){ var f = String(src||'').split('/').pop(); var t = THUMB[f]; return t ? ('t/' + encodeURIComponent(t)) : (src||''); }

  window.FASTYLE_CATALOG = ALL.map(function (p) {
    var sizes = list(p.sizes).map(clean).filter(Boolean);
    if (!sizes.length) sizes = ['ون سايز'];

    var ci = p.colorImages || {};
    var colors = list(p.colors).map(clean).filter(Boolean).map(function (c) {
      var im = ci[c];
      if (Array.isArray(im)) im = im[0];
      return { n: c, h: COL_HEX[c] || '#B9B2A6', img: im || p.image, thumb: thumbOf(im || p.image) };
    });
    if (!colors.length) colors = [{ n: 'أساسي', h: '#B9B2A6', img: p.image, thumb: thumbOf(p.image) }];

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
