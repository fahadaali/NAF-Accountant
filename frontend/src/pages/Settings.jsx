import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { fmtNumber, isolate } from '../lib/format.js';
import { CircleCheck, ShieldCheck, ShieldAlert, Send, ChartColumn, CircleAlert, CircleHelp } from 'lucide-react';
import { Alert, AlertDescription } from '../naf/ui/alert.jsx';
import { Button } from '../naf/ui/button.jsx';
import { Card } from '../naf/ui/card.jsx';
import { PageHeader } from '../naf/ui/page-header.jsx';
import { Spinner } from '../naf/ui/spinner.jsx';
import { Badge } from '../naf/ui/badge.jsx';

const KEY_META = [
  // naf-terms.md «محاسب ناف — نصوص الواجهة»: «مفتاح ‹المنتج›»، واسم المنتج
  // اللاتيني في bdi. وحقول بيسكامب «بيسكامب — ‹اسم الحقل في الواجهة البرمجية›».
  { key: 'TELEGRAM_BOT_TOKEN', label: 'مفتاح تليجرام', hint: 'TELEGRAM_BOT_TOKEN' },
  { key: 'CLAUDE_API_KEY', label: <>مفتاح <bdi>Anthropic</bdi></>, hint: 'CLAUDE_API_KEY' },
  { key: 'WAFEQ_API_KEY', label: 'مفتاح وافق', hint: 'WAFEQ_API_KEY' },
  { key: 'AUTHORIZED_CHAT_IDS', label: 'معرّفات المحادثات المصرّح لها', hint: 'AUTHORIZED_CHAT_IDS' },
  { key: 'DEFAULT_BANK_ACCOUNT_CODE', label: 'رمز الحساب البنكي الافتراضي', hint: 'DEFAULT_BANK_ACCOUNT_CODE' },
  { key: 'VAT_TAX_RATE_ID', label: 'معرّف ضريبة القيمة المضافة', hint: 'VAT_TAX_RATE_ID' },
  { key: 'BASECAMP_CLIENT_ID', label: <>بيسكامب — <bdi>Client ID</bdi></>, hint: 'BASECAMP_CLIENT_ID' },
  { key: 'BASECAMP_CLIENT_SECRET', label: <>بيسكامب — <bdi>Client Secret</bdi></>, hint: 'BASECAMP_CLIENT_SECRET' },
  { key: 'BASECAMP_REFRESH_TOKEN', label: <>بيسكامب — <bdi>Refresh Token</bdi></>, hint: 'BASECAMP_REFRESH_TOKEN' },
  { key: 'BASECAMP_ACCOUNT_ID', label: <>بيسكامب — <bdi>Account ID</bdi></>, hint: 'BASECAMP_ACCOUNT_ID' },
  { key: 'BASECAMP_PROJECT_ID', label: <>بيسكامب — <bdi>Project ID</bdi></>, hint: 'BASECAMP_PROJECT_ID' },
  { key: 'BASECAMP_MESSAGE_BOARD_ID', label: <>بيسكامب — <bdi>Message Board ID</bdi></>, hint: 'BASECAMP_MESSAGE_BOARD_ID' },
  { key: 'ELEVENLABS_API_KEY', label: <>مفتاح <bdi>ElevenLabs</bdi></>, hint: 'ELEVENLABS_API_KEY' },
  { key: 'OPENAI_API_KEY', label: <>مفتاح <bdi>OpenAI</bdi></>, hint: 'OPENAI_API_KEY' },
];

const ASR_LABELS = {
  elevenlabs: { name: 'ElevenLabs Scribe', note: 'أعلى دقة للعربية', variant: 'success' },
  openai: { name: 'OpenAI', note: 'دقة عالية', variant: 'success' },
  cloudflare: { name: 'Cloudflare Whisper', note: 'دقة محدودة للعربية', variant: 'warning' },
};

export default function Settings() {
  const [status, setStatus] = useState(null);
  const [asr, setAsr] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState(null);
  const [reporting, setReporting] = useState(false);

  const loadStatus = async () => {
    try {
      const r = await api.settingsStatus();
      setStatus(r.keys);
      setAsr(r.asrProvider || null);
      setError('');
    } catch (e) {
      setError(e.message);
      setStatus(null);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const runReport = async () => {
    setReporting(true);
    setMsg('');
    try {
      const r = await api.sendReport();
      setMsg(<>تم إرسال التقرير إلى بيسكامب (<bdi>{fmtNumber(r.count)}</bdi> مسودة).</>);
    } catch (e) {
      setError(e.message);
    } finally {
      setReporting(false);
    }
  };

  const runFinancial = async (period) => {
    setReporting(true);
    setMsg('');
    setError('');
    try {
      const r = await api.sendFinancialReport(period);
      setMsg(`تم إرسال التقرير المالي إلى بيسكامب — ${isolate(r.label)}.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setReporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="الإعدادات" description="مفاتيح الربط وإرسال التقارير" />

      {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
      {msg && <Alert variant="success"><CircleCheck /><AlertDescription>{msg}</AlertDescription></Alert>}

      {/* بطاقة «الحساب» (البريد والصلاحية وتسجيل الخروج) نُقلت إلى قائمة الحساب
          في الترويسة: ما يخصّ الحساب موضعه هناك وحده (naf-terms.md §٢). */}

      {/* مزوّد تحويل الصوت */}
      {asr && (
        <Card className="p-6">
          <h3 className="font-bold text-foreground mb-1">تحويل الصوت إلى نص</h3>
          <div className="flex items-center justify-between mt-3">
            <div>
              <div className="font-semibold text-foreground">
                {ASR_LABELS[asr]?.name || asr}
              </div>
              <div className="text-xs text-muted-foreground mt-1">{ASR_LABELS[asr]?.note || ''}</div>
            </div>
            <Badge variant={ASR_LABELS[asr]?.variant || 'default'}>
              <CircleCheck size={16} aria-hidden="true" /> نشط
            </Badge>
          </div>
          {asr === 'cloudflare' && (
            <p className="text-xs text-muted-foreground mt-3">
              لرفع الدقة لأعلى مستوى: أضِف <bdi className="bg-muted px-1 rounded-sm">ELEVENLABS_API_KEY</bdi>{' '}
              كـ<bdi>Secret</bdi> في <bdi>Cloudflare</bdi>، وسينتقل النظام إليه تلقائياً.
            </p>
          )}
        </Card>
      )}

      {/* حالة مفاتيح الربط */}
      <Card className="p-6">
        <h3 className="font-bold text-foreground mb-1">حالة مفاتيح الربط</h3>
        <p className="text-muted-foreground text-sm mb-4">
          المفاتيح الحساسة تُخزَّن بشكل مشفّر في <bdi>Cloudflare Secrets</bdi> ولا تظهر قيمها هنا — فقط حالة توفرها.
          لتحديثها استخدم الأمر: <bdi className="bg-muted px-2 py-1 rounded-sm">wrangler secret put &lt;NAME&gt;</bdi>
        </p>
        <div className="space-y-2">
          {KEY_META.map((k) => {
            const ok = status?.[k.key];
            return (
              <div key={k.key} className="flex items-center justify-between py-2 border-b border-border">
                <div>
                  <div className="font-semibold text-foreground">{k.label}</div>
                  <bdi className="block text-xs text-muted-foreground">{k.hint}</bdi>
                </div>
                {status == null ? (
                  <Badge><CircleHelp size={16} aria-hidden="true" /> غير معروف</Badge>
                ) : ok ? (
                  <Badge variant="success"><ShieldCheck size={16} aria-hidden="true" /> مضبوط</Badge>
                ) : (
                  <Badge variant="destructive"><ShieldAlert size={16} aria-hidden="true" /> غير مضبوط</Badge>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* إجراءات */}
      <Card className="p-6">
        <h3 className="font-bold text-foreground mb-1">إجراءات</h3>
        <p className="text-muted-foreground text-sm mb-4">إرسال التقارير يدوياً إلى بيسكامب.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" onClick={runReport} disabled={reporting}>
            {reporting
              ? <><Spinner /> جارٍ الإرسال</>
              : <><Send size={20} className="rtl:-scale-x-100" aria-hidden="true" /> ملخّص المسودات في وافق</>}
          </Button>
          <Button onClick={() => runFinancial('monthly')} disabled={reporting}>
            {reporting
              ? <><Spinner /> جارٍ الإرسال</>
              : <><ChartColumn size={20} aria-hidden="true" /> التقرير المالي الشهري</>}
          </Button>
          <Button variant="ghost" onClick={() => runFinancial('quarterly')} disabled={reporting}>
            <ChartColumn size={20} aria-hidden="true" /> الربعي
          </Button>
          <Button variant="ghost" onClick={() => runFinancial('annual')} disabled={reporting}>
            <ChartColumn size={20} aria-hidden="true" /> السنوي
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          آلياً: الشهري أول كل شهر، الربعي أول كل ربع، السنوي أول السنة.
        </p>
      </Card>
    </div>
  );
}
