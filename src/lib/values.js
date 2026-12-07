// ============================================================================
// قراءة القيم الواردة — ما ليس تنسيقاً فلا مكان له في مرآة naf-format
// ============================================================================
//
// `src/lib/format.js` نسخة من naf-format بلا تغيير (CLAUDE.md §8)، فلا يُضاف
// إليها شيء. وهذه الثلاث كانت فيه قبل أن يصير نسخة، وليست دوال عرض: تقرأ ما
// تعيده وافق وتنظّفه قبل أن يصل إلى naf-format.
// ============================================================================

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

/**
 * جزء التاريخ `YYYY-MM-DD` من قيمة تبدأ به (وما يبدأ به من طوابع ISO)، أو null.
 *
 * يميّز التاريخ من غيره قبل `formatDate`: تلك تقبل أي قيمة يفهمها `Date`
 * («12» تصير سنة 2001) وترمي على ما لا يفهمه. ويُؤخذ اليوم كما كتبته وافق،
 * فلا ينقل طابعٌ بلا منطقة زمنية تاريخَ القيد إلى يومٍ آخر.
 */
export function isoDatePart(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s]|$)/.exec(String(value || '').trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
