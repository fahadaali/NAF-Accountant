import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtNumber } from '../lib/format.js';
import { RefreshCw, CircleAlert, CircleCheck, CircleSlash } from 'lucide-react';
import { Alert, AlertDescription } from '../naf/ui/alert.jsx';
import { Button } from '../naf/ui/button.jsx';
import { Input } from '../naf/ui/input.jsx';
import { Card } from '../naf/ui/card.jsx';
import { PageHeader } from '../naf/ui/page-header.jsx';
import { Spinner } from '../naf/ui/spinner.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../naf/ui/table.jsx';
import { Badge } from '../naf/ui/badge.jsx';
import { Select } from '../naf/ui/select.jsx';
import { useNotice } from '../naf/ui/notice.jsx';

// نوع الحساب تصنيف لا حالة. كان يأخذ رموز الرسوم: bg-chart-N/10 مع
// text-chart-N. وهي رموز زينة لا رموز نصّ واجهة (§6)، ونصّها يسقط تحت
// AA — قياساً: 3.91 و4.27 و4.33 في الفاتح، و3.02 إلى 3.80 في الداكن،
// أي الخمسة كلها تحت الحدّ في الوضع الداكن.
//
// المتغيّر `outline` من السجلّ حتى تُسجَّل معالجة لونية للتصنيف: حدّ
// ونصّ text-foreground، يتجاوز الحدّ في الوضعين ولا يخترع تخفيفاً.
// معالجة التصنيف بلون مُقترحة في جدول المطابقة المعلّق.
const TYPE_LABELS = {
  asset: { label: 'أصل' },
  liability: { label: 'خصم' },
  equity: { label: 'حقوق ملكية' },
  revenue: { label: 'إيراد' },
  expense: { label: 'مصروف' },
};

const EMPTY = { account_code: '', account_name: '', account_type: 'expense', wafeq_account_id: '' };

export default function Accounts({ isAdmin }) {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState('');
  const notice = useNotice(); // النجاح وخطأ الحفظ رسالةٌ عابرة — naf-notice
  const [form, setForm] = useState(EMPTY);
  const [syncing, setSyncing] = useState(false);
  // النموذج يحفظ بالرمز: رمزٌ موجود في الشجرة يعدّل حسابه، وإلا أُضيف حساب.
  const isExisting = accounts.some((a) => String(a.account_code) === form.account_code.trim());

  const load = async () => {
    try {
      const r = await api.accounts();
      setAccounts(r.accounts);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.addAccount({
        ...form,
        // فارغ = بلا معرّف، لا سلسلة فارغة: العمود يُفحص بـIS NOT NULL.
        wafeq_account_id: form.wafeq_account_id.trim() || null,
      });
      setForm(EMPTY);
      notice.show('تم الحفظ.', 'success');  // naf-terms.md §٤: «تم + المصدر»، و«بنجاح» من النبرة الممنوعة
      load();
    } catch (e) {
      notice.show(e.message, 'error');
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await api.syncAccounts();
      // العدد داخل bdi ومن formatNumber — لا رقم خام في جملة عربية
      // naf-terms.md: سطرٌ واحد في الرسالة العابرة، والعدد معزول.
      notice.show(<>تمت المزامنة — عدد الحسابات: <bdi>{fmtNumber(r.synced)}</bdi></>, 'success');
      load();
    } catch (e) {
      notice.show(e.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* «دليل الحسابات» ممنوعة في naf-terms.md — المعتمد «شجرة الحسابات».
          و«المستعملة» لا «المعتمدة»: «معتمد» حالةٌ مسجّلة لما أقرّه مراجع. */}
      <PageHeader
        title="شجرة الحسابات"
        description="الحسابات المستعملة في توجيه القيود المحاسبية"
        actions={isAdmin ? (
          <Button onClick={sync} disabled={syncing}>
            {syncing
              ? <><Spinner /> جارٍ المزامنة</>
              : <><RefreshCw size={20} aria-hidden="true" /> مزامنة من وافق</>}
          </Button>
        ) : null}
      />

      {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
      {notice.view}

      {/* نموذج إضافة حساب — للمسؤول فقط.
          شرطُ عرضٍ لا `display:none`: الأخير يُبقي النموذج في الشجرة فيبلغه
          قارئ الشاشة ومفتاح Tab، وبقيّة المنصة تُخفي بالشرط. */}
      {isAdmin && (
        <Card className="p-6">
          <h3 className="font-bold text-foreground mb-1">{isExisting ? 'تعديل الحساب' : 'إضافة حساب'}</h3>
          {/* معرّف وافق ليس حقلاً اختيارياً في الأثر: `getActiveAccounts`
              يستبعد كل حساب بلا معرّف، و`postJournalEntryDraft` يرفض ما لا
              يبدأ بـ`acc_`. فحسابٌ يُضاف بدونه يظهر في هذا الجدول ولا
              يستعمله البوت في أي قيد — بلا ما يقول ذلك. */}
          <p className="text-muted-foreground text-sm mb-4">
            معرّف وافق شرطٌ لاستعمال الحساب: ما لا معرّف له يُستبعد من توجيه القيود.
            المزامنة تملؤه تلقائياً، وهذا الحقل لما يُضاف يدوياً.
          </p>
          <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input
              placeholder="رمز الحساب"
              aria-label="رمز الحساب"
              value={form.account_code}
              onChange={(e) => setForm({ ...form, account_code: e.target.value })}
              required
            />
            <Input
              placeholder="اسم الحساب"
              aria-label="اسم الحساب"
              value={form.account_name}
              onChange={(e) => setForm({ ...form, account_name: e.target.value })}
              required
            />
            <Select
              aria-label="نوع الحساب"
              value={form.account_type}
              onChange={(e) => setForm({ ...form, account_type: e.target.value })}
            >
              {Object.entries(TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </Select>
            <Input
              placeholder="acc_…"
              aria-label="معرّف وافق"
              dir="ltr"
              className="text-start"
              value={form.wafeq_account_id}
              onChange={(e) => setForm({ ...form, wafeq_account_id: e.target.value })}
            />
            <Button className="justify-center" type="submit">حفظ</Button>
          </form>
        </Card>
      )}

      {/* جدول الحسابات */}
      <Card className="p-6">
                  <Table>
            <TableHeader>
              <TableRow>
                <TableHead>رمز الحساب</TableHead>
                <TableHead>اسم الحساب</TableHead>
                <TableHead>نوع الحساب</TableHead>
                <TableHead>معرّف وافق</TableHead>
                <TableHead>الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((a) => {
                const t = TYPE_LABELS[a.account_type] || { label: a.account_type };
                return (
                  <TableRow key={a.id}>
                    <TableCell className="text-foreground tabular-nums"><bdi>{a.account_code}</bdi></TableCell>
                    <TableCell className="text-foreground font-semibold">{a.account_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{t.label}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {a.wafeq_account_id ? <bdi>{a.wafeq_account_id}</bdi> : '— غير مزامن'}
                    </TableCell>
                    <TableCell>
                      {a.is_active ? (
                        <Badge variant="success"><CircleCheck size={16} aria-hidden="true" /> نشط</Badge>
                      ) : (
                        <Badge><CircleSlash size={16} aria-hidden="true" /> معطّل</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
      </Card>
    </div>
  );
}
