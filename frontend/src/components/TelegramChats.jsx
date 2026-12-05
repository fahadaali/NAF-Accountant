import { useEffect, useState } from 'react';
import { Bell, CircleAlert, CircleCheck, CircleSlash } from 'lucide-react';
import { api } from '../lib/api.js';
import { Alert, AlertDescription } from '../naf/ui/alert.jsx';
import { Badge } from '../naf/ui/badge.jsx';
import { Button } from '../naf/ui/button.jsx';
import { Card } from '../naf/ui/card.jsx';
import { Checkbox } from '../naf/ui/checkbox.jsx';
import { Input } from '../naf/ui/input.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../naf/ui/table.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

/* محادثات تليجرام المصرّح لها — قسمٌ من «المستخدمون والصلاحيات».

   نُقل من `pages/Team.jsx` حين دُمجت الشاشتان بقرار المالك، بمنطقه كما كان.
   وقسم «مستخدمو لوحة التحكم» بكلمات المرور لم يُنقل: هو نظام الدخول السابق،
   والدخول اليوم موحّد من المركز فلا يدخل أحدٌ بتلك الحسابات. */

const EMPTY_CHAT = { chat_id: '', label: '', is_admin: 0 };

export default function TelegramChats() {
  const [chats, setChats] = useState([]);
  const [chatForm, setChatForm] = useState(EMPTY_CHAT);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [pendingChat, setPendingChat] = useState(null);

  const load = async () => {
    try {
      const c = await api.chats();
      setChats(c.chats);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (fn, successMsg) => {
    setMsg('');
    setError('');
    try {
      await fn();
      setMsg(successMsg);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Card className="p-6 space-y-4">
      {pendingChat && (
        <ConfirmDialog
          open={!!pendingChat}
          onOpenChange={(v) => !v && setPendingChat(null)}
          title="حذف المحادثة"
          description="لن يستقبل النظام عمليات من هذه المحادثة."
          actionLabel="حذف"
          onConfirm={() => run(() => api.deleteChat(pendingChat.chat_id), 'تم الحذف.')}
        />
      )}

      <div>
        <h3 className="font-bold text-foreground mb-1">محادثات تليجرام المصرّح لها</h3>
        <p className="text-muted-foreground text-sm">
          من يستطيع إرسال العمليات للبوت. «مسؤول» يستقبل تنبيهات فشل المهام المجدولة.
          <br />
          لمعرفة معرّف المحادثة: اطلب من الموظف مراسلة البوت، ثم افتح رابط
          {' '}<bdi className="bg-muted px-1 rounded-sm">getUpdates</bdi>{' '}
          الخاص بالبوت.
        </p>
      </div>

      {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
      {msg && <Alert variant="success"><CircleCheck /><AlertDescription>{msg}</AlertDescription></Alert>}

      <form
        className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api.saveChat(chatForm);
            setChatForm(EMPTY_CHAT);
          }, 'تم حفظ المحادثة.');
        }}
      >
        <Input
          required placeholder="معرّف المحادثة" aria-label="معرّف المحادثة" dir="ltr"
          value={chatForm.chat_id}
          onChange={(e) => setChatForm({ ...chatForm, chat_id: e.target.value })}
        />
        <Input
          placeholder="الاسم (اختياري)"
          aria-label="الاسم (اختياري)"
          value={chatForm.label}
          onChange={(e) => setChatForm({ ...chatForm, label: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm text-foreground">
          <Checkbox
            checked={!!chatForm.is_admin}
            onChange={(e) => setChatForm({ ...chatForm, is_admin: e.target.checked ? 1 : 0 })}
          />
          يستقبل التنبيهات
        </label>
        <Button className="justify-center" type="submit">إضافة</Button>
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>المعرّف</TableHead>
            <TableHead>الاسم</TableHead>
            <TableHead>التنبيهات</TableHead>
            <TableHead>الحالة</TableHead>
            <TableHead>إجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {chats.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                لم تُضِف أي محادثة بعد. يُستخدم حالياً المتغيّر <bdi>AUTHORIZED_CHAT_IDS</bdi> الاحتياطي.
              </TableCell>
            </TableRow>
          ) : (
            chats.map((ch) => (
              <TableRow key={ch.chat_id}>
                <TableCell className="text-foreground tabular-nums"><bdi>{ch.chat_id}</bdi></TableCell>
                <TableCell className="text-foreground"><bdi>{ch.label || '—'}</bdi></TableCell>
                <TableCell>{ch.is_admin ? <span className="inline-flex items-center gap-2"><Bell size={16} aria-hidden="true" /> نعم</span> : '—'}</TableCell>
                <TableCell>
                  <Badge variant={ch.is_active ? 'success' : 'default'}>
                    {ch.is_active
                      ? <><CircleCheck size={16} aria-hidden="true" /> نشط</>
                      : <><CircleSlash size={16} aria-hidden="true" /> معطّل</>}
                  </Badge>
                </TableCell>
                <TableCell className="flex gap-3">
                  <Button variant="link" size="sm"
                    className="px-0"
                    onClick={() =>
                      run(
                        () => api.saveChat({ ...ch, is_active: ch.is_active ? 0 : 1 }),
                        'تم التحديث.'
                      )
                    }
                  >
                    {ch.is_active ? 'تعطيل' : 'تفعيل'}
                  </Button>
                  <Button variant="link" size="sm"
                    className="px-0 text-destructive"
                    onClick={() => setPendingChat(ch)}
                  >
                    حذف
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
