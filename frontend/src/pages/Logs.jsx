import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api.js';
import { RefreshCw, CircleAlert, CircleCheck, CircleQuestionMark, Info } from 'lucide-react';
import { fmtDateTime, fmtNumber } from '../lib/format.js';
import { Alert, AlertDescription } from '../naf/ui/alert.jsx';
import { Button } from '../naf/ui/button.jsx';
import { Card } from '../naf/ui/card.jsx';
import { PageHeader } from '../naf/ui/page-header.jsx';
import { FilterChip } from '../naf/ui/filter-chip.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../naf/ui/table.jsx';
import { Badge } from '../naf/ui/badge.jsx';

// الحالات العامة من naf-terms.md § حالات عامة — بأيقونة ونصّ معاً.
const STATUS_META = {
  success: { label: 'نجح', variant: 'success', Icon: CircleCheck },
  error: { label: 'فشل', variant: 'destructive', Icon: CircleAlert },
  info: { label: 'معلومة', variant: 'info', Icon: Info },
};

/* حالةٌ لا يعرفها هذا الجدول تُعرض «غير معروف» (naf-terms.md «حالات عامة»)
   لا «معلومة»: إسقاطها إلى «معلومة» كان يُخفي حالةً لم تُسجَّل. */
const UNKNOWN_STATUS = { label: 'غير معروف', variant: 'default', Icon: CircleQuestionMark };

const ACTION_AR = {
  transcribe: 'تفريغ صوتي',
  claude_analyze: 'تحليل آلي',
  wafeq_post: 'ترحيل إلى وافق',
  wafeq_delete: 'حذف من وافق',
  wafeq_bulk_delete: 'حذف جماعي',
  wafeq_delete_on_edit: 'حذف عند التعديل',
  wafeq_attachment: 'رفع مرفق',
  apply_edit: 'تطبيق تعديل',
  accounts_sync: 'مزامنة الحسابات',
  cron_accounts_sync: 'مزامنة مجدولة',
  cron_recurring: 'تنفيذ العمليات المتكرّرة',
  recurring_post: 'ترحيل عملية متكرّرة',
  basecamp_report: 'تقرير بيسكامب',
  financial_report: 'تقرير مالي',
  process_error: 'خطأ معالجة',
  image_saved_r2: 'حفظ صورة',
  pdf_saved_r2: 'حفظ ملف PDF',
  telegram_webhook: 'ويبهوك تليجرام',
  telegram_notify: 'إشعار تليجرام',
  duplicate_webhook_skipped: 'تجاهل رسالة مكرّرة',
  album_merged: 'دمج صور الرسالة',
  extraction_check: 'فحص القيم المستخرجة',
  telegram_callback: 'اختيار في تليجرام',
  telegram_edited_message: 'تعديل رسالة في تليجرام',
  wafeq_status_sync: 'مزامنة الحالة من وافق',
};

export default function Logs() {
  const [rows, setRows] = useState([]);
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.logs(200);
      setRows(r.logs);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = onlyErrors ? rows.filter((r) => r.status === 'error') : rows;
  const errorCount = rows.filter((r) => r.status === 'error').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="سجلّ النظام"
        description="تتبّع العمليات والأخطاء"
        actions={<>
          {/* شريحة لا زرّ: «الأخطاء فقط» وعددها في count (naf-terms.md «محاسب ناف»).
              CircleAlert لا TriangleAlert: الفشل حدث وقع، والتحذير احتمال. */}
          <FilterChip
            pressed={onlyErrors}
            count={fmtNumber(errorCount)}
            onClick={() => setOnlyErrors((v) => !v)}
          >
            <CircleAlert aria-hidden="true" /> الأخطاء فقط
          </FilterChip>
          <Button variant="ghost" onClick={load}><RefreshCw size={20} aria-hidden="true" /> تحديث</Button>
        </>}
      />

      {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}

      <Card className="p-6">
        {loading ? (
          <p className="text-muted-foreground text-center py-8">جارٍ التحميل</p>
        ) : shown.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">السجلّ فارغ. تظهر هنا أحداث النظام أولاً بأول.</p>
        ) : (
                      <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الوقت</TableHead>
                  <TableHead>الإجراء</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>العملية</TableHead>
                  <TableHead>التفاصيل</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((l) => (
                  <TableRow key={l.id} className="align-top">
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      <bdi>{fmtDateTime(l.timestamp)}</bdi>
                    </TableCell>
                    {/* العنوان قد يخلط العربية بصيغة لاتينية (حفظ ملف PDF) فيُعزل اتجاهياً */}
                    <TableCell className="text-foreground">
                      {/* المفتاح اللاتيني لا يظهر للقارئ (naf-terms.md «أحداث سجلّ النظام»). */}
                      <bdi>{ACTION_AR[l.action] || 'غير معروف'}</bdi>
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const st = STATUS_META[l.status] || UNKNOWN_STATUS;
                        return (
                          <Badge variant={st.variant}>
                            <st.Icon size={16} aria-hidden="true" /> {st.label}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm tabular-nums">
                      {l.transaction_id ? <bdi>{fmtNumber(l.transaction_id)}</bdi> : '—'}
                    </TableCell>
                    <TableCell className="text-foreground text-sm">
                      <bdi className="block max-w-md break-words">{l.error_details || '—'}</bdi>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
        )}
      </Card>
    </div>
  );
}
