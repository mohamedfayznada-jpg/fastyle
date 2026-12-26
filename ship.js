// Fastyle — الشحن حسب المحافظة ومصدر المنتج
// المصادر: angazny (آنجزني) · malik (مكتب مالك/نور القمر @malabiskajwal) · ashraf (مكتب بداية جديدة @Ashraf244)
// القاعدة: السلة اللي فيها أكتر من مورد → الأعلى سعرًا لكل محافظة. ممنوع رقم مخترع: أي محافظة مش في جدول المورد = «يتحدد عند التأكيد».
var FASTYLE_SHIP = {
  angazny: {
    label: 'آنجزني',
    flat: 80,
    na: ['مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد']
  },
  malik: {
    label: 'مكتب مالك',
    map: {
      'القاهرة': 70, 'الجيزة': 70,
      'الإسكندرية': 80, 'الغربية': 80, 'المنوفية': 80, 'الشرقية': 80, 'القليوبية': 80,
      'الدقهلية': 80, 'كفر الشيخ': 80, 'دمياط': 80, 'الإسماعيلية': 80, 'بورسعيد': 80,
      'السويس': 80, 'البحيرة': 80,
      'الفيوم': 80, 'بني سويف': 80, 'المنيا': 80, 'أسيوط': 80, 'سوهاج': 80, 'قنا': 80,
      'الأقصر': 80, 'أسوان': 80,
      'الوادي الجديد': 120, 'البحر الأحمر': 120, 'جنوب سيناء': 120, 'مطروح': 120
    },
    na: [],
    unknown: ['شمال سيناء']
  },
  ashraf: {
    label: 'بداية جديدة',
    map: {
      'القاهرة': 70,
      'الدقهلية': 90,
      'الإسكندرية': 85, 'الغربية': 85, 'المنوفية': 85, 'الشرقية': 85, 'القليوبية': 85,
      'كفر الشيخ': 85, 'دمياط': 85, 'الإسماعيلية': 85, 'البحيرة': 85,
      'الفيوم': 90, 'بني سويف': 90, 'المنيا': 90, 'أسيوط': 90, 'سوهاج': 90, 'قنا': 90,
      'الأقصر': 90, 'أسوان': 90,
      'مطروح': 120, 'الوادي الجديد': 120, 'البحر الأحمر': 120, 'جنوب سيناء': 120
    },
    na: ['شمال سيناء'],
    unknown: ['بورسعيد', 'السويس']
  }
};

/* سعر الشحن لمورد واحد في محافظة: {price:Number|null, na:Boolean} */
function shipOne(src, gov) {
  var t = FASTYLE_SHIP[src];
  if (!t || !gov) return { price: null, na: false };
  if (t.na && t.na.indexOf(gov) >= 0) return { price: null, na: true };
  if (t.map && typeof t.map[gov] === 'number') return { price: t.map[gov], na: false };
  if (t.unknown && t.unknown.indexOf(gov) >= 0) return { price: null, na: false };
  if (typeof t.flat === 'number') return { price: t.flat, na: false };
  return { price: null, na: false };
}

/* نتيجة السلة كلها: {price, na, unknown} */
function shipForCart(srcs, gov) {
  if (!gov || !srcs || !srcs.length) return { price: null, na: false, unknown: true };
  var max = null, unknown = false;
  for (var i = 0; i < srcs.length; i++) {
    var r = shipOne(srcs[i], gov);
    if (r.na) return { price: null, na: true, unknown: false };
    if (r.price === null) unknown = true;
    else if (max === null || r.price > max) max = r.price;
  }
  return { price: max, na: false, unknown: unknown || max === null };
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
