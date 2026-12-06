// ============================================================================
// تنسيق القيم — النظير الخادمي لـ `naf-format` في السجلّ
// ============================================================================
//
// اللوحة تستورد `naf-format` من السجلّ، والعامل لا يستطيع: `frontend/src/naf`
// ليس على مسار الاستيراد هنا. فتُكرَّر القواعد الثلاث التي يحتاجها الخادم —
// العزل الاتجاهي، وصيغة الرقم، وصيغة التاريخ — في ملف واحد لا في كل مستدعٍ.
// أي تغيير في القاعدة يحدث في السجلّ أولاً ثم يُنقل هنا.
// ============================================================================

/**
 * عزل اتجاهي — U+2068 … U+2069.
 *
 * كل رقم وتاريخ ومبلغ داخل نصّ عربي يُعزل، وإلا انقلب ترتيبه. و`<bdi>` لا
 * يصلح في السلاسل الخام ولا في الأسطح التي تُنقّي الوسوم (تليجرام، بيسكامب)،
 * فالمحرفان أسلم: نصٌّ عادي لا يستطيع مُنقٍّ حذفه.
 */
export function isolate(value) {
  return `⁨${value}⁩`;
}

/* المبالغ: خانتان عشريتان دائماً وفاصلة للآلاف — قاعدة `naf-terms` §٥. */
const AMOUNT_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/* الأرقام غير المالية (عدد، نسبة): فاصلة للآلاف بلا أصفار زائدة. إلزام
   العدد بخانتين عشريتين يجعل «١٢ عملية» تُقرأ «12.00 عملية». */
const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** مبلغ بخانتين عشريتين، بلا رمز عملة. غير معزول — العزل عند التركيب. */
export function formatAmount(value) {
  return AMOUNT_FORMAT.format(Number(value || 0));
}

/**
 * مبلغ بالريال نصّاً: «12,400.00 ر.س» — لأسطح الرسائل وPDF (CLAUDE.md §٨).
 * توأم `formatSar` في naf-format: المسافة غير قابلة للكسر فلا ينفصل الرمز عن
 * رقمه في آخر السطر. غير معزول — العزل عند التركيب.
 */
export function formatSar(value) {
  return `${formatAmount(value)}\u00A0ر.س`;
}

/** مبلغ بالدولار: «12.40 $» — توأم `formatUsd` في naf-format. */
export function formatUsd(value) {
  return `${formatAmount(value)}\u00A0$`;
}

/** مبلغ بعملةٍ أجنبية غيرهما برمزها الدولي: «12.40 EUR» — توأم `formatCurrency`. */
export function formatCurrency(value, code) {
  return `${formatAmount(value)}\u00A0${String(code).toUpperCase()}`;
}

/**
 * الشهر والسنة «2026/07» — توأم `formatMonth` في naf-format. أسماء الأشهر ليست
 * صيغة معتمدة لعرض قيمة تاريخ (naf-terms.md §٥)، ومنها فترة التقرير.
 * @param {number} year
 * @param {number} monthIndex من 0 إلى 11
 */
export function formatMonth(year, monthIndex) {
  return `${year}/${String(monthIndex + 1).padStart(2, '0')}`;
}

/* العدد ومعدوده — توأم `formatCount` و`COUNT_FORMS` في naf-format (naf-terms.md
   «العدد والمعدود»). الفئة من Intl.PluralRules("ar")، والصفر يأخذ صيغة other،
   والرقم معزول الاتجاه. وما تحتاجه رسائل هذه المنصة من الصيغ وحده، حرفياً. */
const PLURAL = new Intl.PluralRules('ar');
const INTEGER_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export const COUNT_FORMS = {
  draft: { one: 'مسودة واحدة', two: 'مسودتان', few: '{n} مسودات', many: '{n} مسودةً', other: '{n} مسودة' },
  field: { one: 'حقل واحد', two: 'حقلان', few: '{n} حقول', many: '{n} حقلاً', other: '{n} حقل' },
  page: { one: 'صفحة واحدة', two: 'صفحتان', few: '{n} صفحات', many: '{n} صفحةً', other: '{n} صفحة' },
};

export function formatCount(value, forms) {
  const category = PLURAL.select(value);
  const form = category === 'zero' ? forms.other : forms[category];
  return form.replace('{n}', isolate(INTEGER_FORMAT.format(value)));
}

/* التوقيت — توأم ‎zoned()‎ و‎DEFAULT_TIME_ZONE‎ في naf-format. العامل يعمل
   بتوقيت UTC، فطابعٌ في الحادية عشرة ليلاً بتوقيت الرياض يقع في اليوم التالي
   هناك. كل «اليوم» و«الشهر الحالي» في الخادم من هنا، لا من ‎getUTC*‎ ولا من
   إزاحة ثلاث ساعات تُكتب باليد (CLAUDE.md §٨). */
export const DEFAULT_TIME_ZONE = 'Asia/Riyadh';
const PARTS_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: DEFAULT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * أجزاء التاريخ بتوقيت الرياض، أرقاماً: الشهر من 0 إلى 11 كـ‎Date‎.
 * @param {Date|number|string} [value] الآن افتراضاً.
 * @returns {{ year:number, monthIndex:number, day:number }}
 */
export function riyadhParts(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const parts = PARTS_FORMAT.formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), monthIndex: get('month') - 1, day: get('day') };
}

/** التاريخ ‎YYYY-MM-DD‎ بتوقيت الرياض — قيمةٌ تُخزَّن أو تُرسل، لا تُعرض. */
export function riyadhDateISO(value = new Date()) {
  const { year, monthIndex, day } = riyadhParts(value);
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** رقم غير ماليّ (عدد، نسبة) بفاصلة آلاف. */
export function formatNumber(value) {
  return NUMBER_FORMAT.format(Number(value || 0));
}

/**
 * تاريخ ميلادي بصيغة `2026/07/26` من `2026-07-26` (وما يبدأ بها من طوابع ISO).
 * @returns {string|null} null إن لم تكن القيمة تاريخاً بهذا الشكل — فلا يُخمَّن.
 */
export function formatDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s]|$)/.exec(String(value || '').trim());
  return m ? `${m[1]}/${m[2]}/${m[3]}` : null;
}

/** قيمة رقمية نصّاً — وافق تُرجع الأعشار سلاسل ("1234.00") لا أرقاماً. */
export function asNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value);
  return null;
}

/** تهريب نصّ وارد قبل وضعه في متن HTML. */
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
