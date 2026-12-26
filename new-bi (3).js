/* Fastyle — bilingual helpers for the new preview pages (English primary, Arabic small underneath) */
window.FX = (function () {

  var CAT_EN = {
    'ترنجات': 'Tracksuits', 'سويتشيرتات وهودي': 'Sweatshirts & Hoodies', 'بنطلونات': 'Trousers',
    'جواكت': 'Jackets', 'ملابس': 'Clothing', 'قمصان': 'Shirts', 'نسائي': 'Women',
    'بالطو وترنش': 'Coats & Trenches', 'فساتين': 'Dresses', 'أطقم': 'Sets',
    'طقم': 'Sets', 'سوت': 'Sets', 'دريس': 'Dresses', 'اسدال': 'Abayas',
    'قميص/بلوزة': 'Shirts & Blouses', 'سالوبيت': 'Jumpsuits', 'أخرى': 'More', 'تونيك': 'Tunics'
  };

  var TYPE_EN = {
    'ترنجات': 'Tracksuit', 'سويتشيرتات وهودي': 'Hoodie', 'بنطلونات': 'Trousers',
    'جواكت': 'Jacket', 'ملابس': 'Piece', 'قمصان': 'Shirt', 'نسائي': 'Piece',
    'بالطو وترنش': 'Coat', 'فساتين': 'Dress', 'أطقم': 'Set',
    'طقم': 'Set', 'سوت': 'Set', 'دريس': 'Dress', 'اسدال': 'Abaya',
    'قميص/بلوزة': 'Blouse', 'سالوبيت': 'Jumpsuit', 'أخرى': 'Piece', 'تونيك': 'Tunic'
  };

  var COL_EN = {
    'اسود': 'Black', 'أسود': 'Black', 'ابيض': 'White', 'أبيض': 'White', 'بيج': 'Beige',
    'رمادي': 'Grey', 'رمادي غامق': 'Charcoal', 'كحلي': 'Navy', 'زيتي': 'Olive', 'زتوني': 'Olive',
    'لبني': 'Light blue', 'جنزاري': 'Denim', 'جينزاي': 'Denim', 'جملي': 'Camel',
    'نبيتي': 'Maroon', 'مينت': 'Mint', 'موف': 'Mauve', 'فضي': 'Silver',
    'ازرق': 'Blue', 'أزرق': 'Blue', 'أزرق فاتح': 'Sky blue', 'بينك': 'Pink',
    'اخضر': 'Green', 'أخضر': 'Green', 'برجندي': 'Burgundy', 'برجاندي': 'Burgundy',
    'اورنج': 'Orange', 'أصفر': 'Yellow', 'بني': 'Brown', 'كاروهات': 'Checked',
    'منت': 'Mint', 'منت جرين': 'Mint green', 'اسود * ابيض': 'Black & white',
    'أبيض/كريمي': 'Cream', 'كاروهات رمادي': 'Grey check', 'أساسي': 'Standard'
  };

  var QUAL = [
    ['وتر بروف', 'Waterproof'], ['ووتر بروف', 'Waterproof'], ['شتوي', 'Winter'],
    ['مبطن', 'Padded'], ['تقيل', 'Heavyweight'], ['ميلتون', 'Melton'], ['جوخ', 'Wool'],
    ['قطن', 'Cotton'], ['كتان', 'Linen'], ['تريكو', 'Knit'], ['جينز', 'Denim'],
    ['بوكس فيت', 'Boxy fit'], ['اوفر سايز', 'Oversized'], ['كلاسيك', 'Classic'],
    ['مشجر', 'Checked'], ['بليسيه', 'Pleated'], ['كروب', 'Cropped'], ['وايد ليج', 'Wide leg'],
    ['قطعتين', 'Two-piece'], ['3قطع', 'Three-piece'], ['3 قطعة', 'Three-piece'],
    ['تونيك', 'Tunic'], ['طويل', 'Long'], ['كاجوال', 'Casual'], ['رياضي', 'Sport']
  ];

  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function secEn(p) { return p && p.section === 'حريمي' ? 'Women' : 'Men'; }
  function catEn(c) { return CAT_EN[c] || 'Collection'; }
  function typeEn(c) { return TYPE_EN[c] || 'Piece'; }

  function enName(p) {
    if (!p) return 'Fastyle';
    var q = [];
    QUAL.forEach(function (k) {
      if (String(p.name || '').indexOf(k[0]) >= 0 && q.indexOf(k[1]) < 0) q.push(k[1]);
    });
    return q.slice(0, 2).concat([typeEn(p.category)]).join(' ');
  }

  function colorEn(c) { return COL_EN[clean(c)] || ''; }

  /* English primary line with the Arabic underneath, small */
  function bi(en, ar) {
    if (!ar) return '<span class="bi"><span class="en">' + en + '</span></span>';
    return '<span class="bi"><span class="en">' + en + '</span><span class="ar">' + ar + '</span></span>';
  }

  /* women's catalogue stores sizes/colours as free text — make them safe for the page */
  function normalize(p) {
    if (!p) return p;
    if (!Array.isArray(p.sizes)) {
      var s = clean(p.sizes);
      p.sizes = s ? [s] : ['ون سايز'];
    } else {
      p.sizes = p.sizes.map(clean).filter(Boolean);
      if (!p.sizes.length) p.sizes = ['ون سايز'];
    }
    var cols = Array.isArray(p.colors) ? p.colors.map(clean) : (clean(p.colors) ? [clean(p.colors)] : []);
    cols = cols.filter(function (c) { return c && c.length <= 18 && c.split(' ').length <= 3; });
    if (!cols.length) { p.colors = ['أساسي']; p._stdColor = true; }
    else p.colors = cols;
    if (!p.desc && p.material) p.desc = clean(p.material);
    return p;
  }

  return {
    clean: clean, secEn: secEn, catEn: catEn, typeEn: typeEn, enName: enName,
    colorEn: colorEn, bi: bi, normalize: normalize
  };
})();
