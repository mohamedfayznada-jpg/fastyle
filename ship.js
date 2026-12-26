// Fastyle — الشحن حسب المصدر والمحافظة
// البيانات بتتقرأ من shipping-rates.json (الملف الرسمي)، ولو الجدول موجود في Supabase
// (public.shipping_rates) بيتحدّث منه تلقائيًا للقراءة بس.
// القاعدة: سعر المصدر للمحافظة، ولو السلة فيها أكتر من مصدر ناخد أعلى سعر،
// وأي مصدر مش بيشحن للمحافظة → الطلب كله «غير متاح».
var FASTYLE_SHIP = {
  angazny: { label: 'آنجزني' },
  bidaya:  { label: 'مكتب بداية جديدة' },
  malek:   { label: 'مكتب مالك' },
  /* أسماء المصادر زي ما هي متسجلة في بيانات المنتجات */
  ashraf:  { label: 'مكتب بداية جديدة' },
  malik:   { label: 'مكتب مالك' }
};

var FASTYLE_SHIP_DATA = null;

/* تحميل متزامن لملف الأسعار (صغير، نفس الأصل، وبيتقري مرة واحدة) */
(function () {
  try {
    var x = new XMLHttpRequest();
    x.open('GET', 'shipping-rates.json?v=1', false);
    x.send(null);
    if ((x.status === 200 || x.status === 0) && x.responseText) {
      FASTYLE_SHIP_DATA = JSON.parse(x.responseText);
    }
  } catch (e) { FASTYLE_SHIP_DATA = null; }
})();

/* احتياطي لو ملف الأسعار مش قابل للقراءة: 80 ج.م لكل مصدر، و4 محافظات غير متاحة */
var SHIP_FALLBACK = (function () {
  var govs = ["القاهرة","الجيزة","الإسكندرية","الدقهلية","الشرقية","المنوفية","القليوبية","البحيرة","الغربية","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
  var na = ["مطروح","شمال سيناء","جنوب سيناء","الوادي الجديد"];
  var rates = {};
  govs.forEach(function (g) { rates[g] = na.indexOf(g) >= 0 ? null : 80; });
  return {
    source_aliases: { malik: 'malek', ashraf: 'bidaya' },
    sources: {
      angazny: { label: 'آنجزني', rates: rates, rules: { per_order: true, free_shipping: false } },
      bidaya:  { label: 'مكتب بداية جديدة', rates: rates, rules: { per_order: true, free_shipping: false } },
      malek:   { label: 'مكتب مالك', rates: rates, rules: { per_order: true, free_shipping: false } }
    }
  };
})();
if (!FASTYLE_SHIP_DATA) FASTYLE_SHIP_DATA = SHIP_FALLBACK;

function shipCanon(src) {
  var d = FASTYLE_SHIP_DATA;
  var s = String(src || 'angazny');
  if (d && d.source_aliases && d.source_aliases[s]) s = d.source_aliases[s];
  return s;
}

/* سعر الشحن لمصدر واحد في محافظة: {price:Number|null, na:Boolean} */
function shipOne(src, gov) {
  var s = shipCanon(src);
  var d = FASTYLE_SHIP_DATA;
  if (!gov) return { price: null, na: false };
  if (!d || !d.sources || !d.sources[s]) return { price: null, na: true };
  var r = d.sources[s].rates || {};
  var p = (Object.prototype.hasOwnProperty.call(r, gov)) ? r[gov] : null;
  if (p === null || typeof p !== 'number') return { price: null, na: true };
  return { price: p, na: false };
}

/* نتيجة السلة: أعلى سعر بين المصادر، و«غير متاح» لو أي مصدر مش بيشحن للمحافظة */
function shipForCart(srcs, gov) {
  if (!gov) return { price: null, na: false, unknown: true };
  var list = (srcs && srcs.length) ? srcs : ['angazny'];
  var max = null;
  for (var i = 0; i < list.length; i++) {
    var r = shipOne(list[i], gov);
    if (r.na) return { price: null, na: true, unknown: false };
    if (max === null || r.price > max) max = r.price;
  }
  if (max === null) return { price: null, na: false, unknown: true };
  return { price: max, na: false, unknown: false };
}

/* المصادر اللي في السلة (بدون تكرار) */
function srcsOf(items) {
  var out = [];
  (items || []).forEach(function (it) {
    var s = it.src || 'angazny';
    if (out.indexOf(s) < 0) out.push(s);
  });
  return out;
}

/* قواعد المصادر اللي في السلة (زي شرط الدفع عند الاستلام) */
function shipRulesFor(srcs) {
  var out = [];
  var d = FASTYLE_SHIP_DATA;
  if (!d || !d.sources) return out;
  (srcs && srcs.length ? srcs : ['angazny']).forEach(function (s) {
    var c = shipCanon(s);
    var src = d.sources[c];
    if (src && src.rules) out.push({ source: c, label: src.label, rules: src.rules, notes: src.notes || {} });
  });
  return out;
}

/* تحديث اختياري من قاعدة البيانات (قراءة عامة بس) — لو الجدول موجود */
(function () {
  var URL = 'https://vfxuclytapxjgxgbnprp.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmeHVjbHl0YXB4amd4Z2JucHJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNTc2MTksImV4cCI6MjExMjkzMzYxOX0.-SsH_4FMtJLxJyNelH_sb-aXKhT53pbk8PrWH3Ood5c';
  if (typeof fetch !== 'function') return;
  try {
    fetch(URL + '/rest/v1/shipping_rates?select=source,governorate,price,available', {
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
      if (!rows || !rows.length || !FASTYLE_SHIP_DATA) return;
      rows.forEach(function (row) {
        var s = shipCanon(row.source);
        var src = FASTYLE_SHIP_DATA.sources[s];
        if (!src) return;
        src.rates = src.rates || {};
        src.rates[row.governorate] = row.available ? Number(row.price) : null;
      });
    }).catch(function () {});
  } catch (e) {}
})();
