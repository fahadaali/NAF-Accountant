import Money from './Money.jsx';
import { formatCurrency, formatUsd } from '../naf/lib/format.js';

/**
 * مبلغ بعملته — naf-terms.md §٥ «المبالغ».
 *
 * الريال يمرّ إلى `Money` من السجلّ: رمز U+20C1 وبديله «ر.س» وضبط ارتفاعه،
 * كلّه هناك. والدولار بـ`formatUsd` («12.40 $»)، وكل عملةٍ أجنبية غيرهما
 * برمزها الدولي بـ`formatCurrency` («12.40 EUR»). والمبلغ معزول الاتجاه مع
 * رمزه، وأرقامه جدولية.
 *
 * التنسيق من naf-format حصراً — لا تنسّق مبلغاً في مكوّن.
 */
export default function Amount({ value, currency = 'SAR', className, ...props }) {
  const code = String(currency || 'SAR').toUpperCase();
  if (code === 'SAR') {
    return <Money value={value} className={className} {...props} />;
  }
  const text = code === 'USD' ? formatUsd(Number(value || 0)) : formatCurrency(Number(value || 0), code);
  return (
    <bdi className={['tabular-nums', className].filter(Boolean).join(' ')} {...props}>
      {text}
    </bdi>
  );
}
