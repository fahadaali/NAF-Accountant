import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import SourceIcon from '../components/SourceIcon.jsx';
import { CircleAlert } from 'lucide-react';
import { fmtDateTime, fmtNumber } from '../lib/format.js';
import { Alert, AlertDescription } from '../naf/ui/alert.jsx';
import { Card } from '../naf/ui/card.jsx';
import { PageHeader } from '../naf/ui/page-header.jsx';
import { StatCard } from '../naf/ui/stat-card.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../naf/ui/table.jsx';

// الأيقونات من naf-icons.md، والخلفية والنصّ من --*-soft و --*-strong
// (CLAUDE.md §6) لا من تخفيف مكتوب باليد ولا من درجة لوحة.
//
// «فاشلة» ممنوعة في naf-terms.md — المعتمد «فشلت».
//
// وأيقونة posted هي CircleCheck لا FilePen: naf-terms.md يسجّل
// `posted | مُرحّلة | CircleCheck`، و FilePen مسجّلة لـ«مسودة». كانت
// أيقونة المسودة باقية بعد تصحيح التسمية من «مسودات في وافق».
// عناوين بطاقات العدّ من naf-terms.md «عناوين بطاقات العدّ». والبطاقة من
// السجلّ (StatCard) تملك مقاساتها؛ الأولى مرفوعة كما في معاينة /shell.
const STAT_CARDS = [
  { key: 'total', label: 'إجمالي العمليات', featured: true },
  { key: 'postedToWafeq', label: 'مُرحّلة إلى وافق' },
  { key: 'analyzed', label: 'قيد التحليل' },
  { key: 'failed', label: 'العمليات التي فشلت' },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, postedToWafeq: 0, byStatus: [] });
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, t] = await Promise.all([api.stats(), api.transactions({ limit: 8 })]);
        setStats(s);
        setRecent(t.transactions);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // `postedToWafeq` يُحسب في الخادم بوجود مستند وافق لا بالحالة وحدها —
  // فالبطاقة تقول «مُرحّلة إلى وافق» ولا تعدّ ما لا مستند له.
  const countFor = (key) => {
    if (key === 'total') return stats.total;
    if (key === 'postedToWafeq') return stats.postedToWafeq ?? 0;
    return stats.byStatus?.find((r) => r.status === key)?.count || 0;
  };

  if (loading) return <p className="text-muted-foreground">جارٍ التحميل</p>;

  return (
    <div className="space-y-8">
      <PageHeader title="لوحة التحكم" description="نظرة عامة على العمليات المحاسبية الآلية" />

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>
            تعذّر جلب البيانات: {error} — تأكد من ضبط مفتاح لوحة التحكم في الإعدادات.
          </AlertDescription>
        </Alert>
      )}

      {/* البطاقات الإحصائية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((c) => (
          <StatCard key={c.key} label={c.label} value={fmtNumber(countFor(c.key))} featured={c.featured} />
        ))}
      </div>

      {/* أحدث العمليات */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-foreground mb-4">أحدث العمليات</h3>
        {recent.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">لم تصل أي عملية بعد. أرسل أول عملية من بوت تليجرام.</p>
        ) : (
                      <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>المصدر</TableHead>
                  <TableHead>النص</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>التاريخ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-foreground tabular-nums"><bdi>{fmtNumber(t.id)}</bdi></TableCell>
                    <TableCell>
                      <SourceIcon type={t.source_type} withLabel />
                    </TableCell>
                    <TableCell className="text-foreground"><bdi className="block max-w-xs truncate">{t.raw_text || '—'}</bdi></TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      <bdi>{fmtDateTime(t.created_at)}</bdi>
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
