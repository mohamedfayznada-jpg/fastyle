// Fastyle — الشحن حسب المحافظة
// المصدر: بيانات آنجزني الحقيقية (اتأكدت من فورم الأوردر) — 80 ج.م لكل أوردر لكل المحافظات المتاحة،
// ومفيش شحن مجاني، ومفيش فرق بين محافظة ومحافظة.
// 4 محافظات آنجزني مش بتشحن لها: مطروح · شمال سيناء · جنوب سيناء · الوادي الجديد.
// ملاحظة: أسماء الموردين محفوظة زي ما هي عشان باقي الكود بيستخدمها، لكن السعر واحد للكل.
var FASTYLE_SHIP = {
  angazny: { label: 'آنجزني', flat: 80, na: ['مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد'] },
  malik:   { label: 'مكتب مالك', flat: 80, na: ['مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد'] },
  ashraf:  { label: 'بداية جديدة', flat: 80, na: ['مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد'] }
};

/* سعر الشحن لمورد واحد في محافظة: {price:Number|null, na:Boolean} */
function shipOne(src, gov) {
  var t = FASTYLE_SHIP[src] || FASTYLE_SHIP.angazny;
  if (!gov) return { price: null, na: false };
  if (t.na && t.na.indexOf(gov) >= 0) return { price: null, na: true };
  return { price: t.flat, na: false };
}

/* نتيجة السلة كلها: {price, na, unknown} */
function shipForCart(srcs, gov) {
  if (!gov) return { price: null, na: false, unknown: true };
  var list = (srcs && srcs.length) ? srcs : ['angazny'];
  for (var i = 0; i < list.length; i++) {
    var r = shipOne(list[i], gov);
    if (r.na) return { price: null, na: true, unknown: false };
  }
  return { price: 80, na: false, unknown: false };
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
