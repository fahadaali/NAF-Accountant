// ============================================================================
// ملف PDF للتقرير المالي ورفعه إلى «المستندات والملفات» في بيسكامب.
//   npm run check:routes
//
// بلا شبكة وبلا متصفّح: المتصفّح يُستبدل بدالة تعيد بايتات ثابتة، ونداءات
// بيسكامب ووافق تُعترض وتُسجَّل.
//
//   1. المستند عربيّ الاتجاه، بخطّ المنصة الوحيد، وبلا متغيرات CSS.
//   2. الرفع ثلاث خطوات بالترتيب، والرسالة تحمل رابط الملف.
//   3. BASECAMP_VAULT_ID يُغني عن البحث في أدوات المشروع.
//   4. تعذّر الملف لا يمنع الرسالة، ويُذكر في متنها.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildReportDocument, renderReportPdf } from '../src/services/report_pdf.js';
import { generateAndSendFinancialReport } from '../src/routes/reports.js';

const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // "%PDF"
const fakePdf = async () => PDF_BYTES;

function stubEnv(extra = {}) {
  return {
    WAFEQ_API_KEY: 'k',
    WAFEQ_CURRENCY: 'SAR',
    BASECAMP_TOKEN: 't',
    BASECAMP_ACCOUNT_ID: '1',
    BASECAMP_PROJECT_ID: '2',
    BASECAMP_MESSAGE_BOARD_ID: '3',
    DB: {
      prepare: () => ({ bind: () => ({ run: async () => {}, all: async () => ({ results: [] }) }), all: async () => ({ results: [] }) }),
    },
    ...extra,
  };
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** يعترض الشبكة: وافق ببيانات ثابتة، وبيسكامب بحسب المسار. */
function stubNetwork() {
  const calls = [];
  let message = null;
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    calls.push({ href, init });
    if (href.includes('profit-and-loss')) return json({ results: [{ account_name: 'أتعاب', amount: '10.00' }] });
    if (href.includes('trial-balance')) return json({ results: [] });
    if (href.includes('/attachments.json')) return json({ attachable_sgid: 'sgid-1' });
    if (href.endsWith('/projects/2.json')) {
      return json({ dock: [{ name: 'message_board', id: 3 }, { name: 'vault', id: 77 }] });
    }
    if (href.includes('/uploads.json')) return json({ id: 9, app_url: 'https://3.basecamp.com/1/buckets/2/uploads/9' });
    if (href.includes('/messages.json')) { message = JSON.parse(init.body); return json({ id: 1 }); }
    if (href.includes('telegram')) return json({ ok: true });
    throw new Error(`نداء غير متوقّع: ${href}`);
  };
  return { calls, message: () => message, restore: () => { globalThis.fetch = original; } };
}

// ---------------------------------------------------------------------------
// ١. المستند
// ---------------------------------------------------------------------------

test('المستند عربيّ RTL بخطّ المنصة وحده، ولا يعتمد متغيرات CSS', () => {
  const html = buildReportDocument({ title: 'التقرير المالي (شهري) — أكتوبر 2026', bodyHtml: '<h2>x</h2>' });
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /family=IBM\+Plex\+Sans\+Arabic:wght@400;500;600;700/);
  assert.ok(!html.includes('var(--'), 'المتصفّح المنفصل لا يقرأ متغيرات المنصة');
  assert.ok(!/font-family:(?![^;]*IBM Plex Sans Arabic)/.test(html), 'خط واحد');
  assert.ok(!/(margin|padding)-(left|right)|text-align:\s*(left|right)/.test(html), 'لا خصائص اتجاه فيزيائية');
});

test('العنوان يُهرَّب في المستند', () => {
  const html = buildReportDocument({ title: '<script>', bodyHtml: '' });
  assert.ok(!html.includes('<title><script>'));
});

test('بلا ربط BROWSER يُرفض التوليد برسالة تقول ما العمل', async () => {
  await assert.rejects(() => renderReportPdf({}, '<p></p>'), /BROWSER/);
});

test('التوليد يغلق المتصفّح دائماً ويعيد البايتات', async () => {
  let closed = false;
  const page = {
    setContent: async () => {},
    evaluate: async () => {},
    pdf: async () => PDF_BYTES,
  };
  const launch = async () => ({ newPage: async () => page, close: async () => { closed = true; } });
  const out = await renderReportPdf({ BROWSER: {} }, '<p></p>', { launch });
  assert.deepEqual(out, PDF_BYTES);
  assert.ok(closed);
});

// ---------------------------------------------------------------------------
// ٢. الرفع والرسالة
// ---------------------------------------------------------------------------

test('الملف يُرفع إلى مجلد المشروع والرسالة تحمل رابطه', async () => {
  const net = stubNetwork();
  try {
    const result = await generateAndSendFinancialReport(stubEnv(), 'monthly', { renderPdf: fakePdf });
    const paths = net.calls.map((c) => c.href).filter((h) => h.includes('basecampapi.com'));

    const iAtt = paths.findIndex((h) => h.includes('/attachments.json'));
    const iProj = paths.findIndex((h) => h.endsWith('/projects/2.json'));
    const iUp = paths.findIndex((h) => h.includes('/buckets/2/vaults/77/uploads.json'));
    const iMsg = paths.findIndex((h) => h.includes('/messages.json'));
    assert.ok(iAtt >= 0 && iAtt < iProj && iProj < iUp && iUp < iMsg, 'مرفق ← مجلد ← رفع ← رسالة');

    const att = net.calls.find((c) => c.href.includes('/attachments.json'));
    assert.equal(att.init.headers['Content-Type'], 'application/pdf');
    assert.equal(att.init.body, PDF_BYTES);
    assert.match(att.href, /name=naf-financial-report-monthly-.*\.pdf/);

    const up = JSON.parse(net.calls.find((c) => c.href.includes('/uploads.json')).init.body);
    assert.equal(up.attachable_sgid, 'sgid-1');
    assert.match(up.base_name, /^التقرير المالي \(شهري\)/);

    assert.match(net.message().content, /href="https:\/\/3\.basecamp\.com\/1\/buckets\/2\/uploads\/9"/);
    assert.equal(result.fileUrl, 'https://3.basecamp.com/1/buckets/2/uploads/9');
    assert.equal(result.fileError, null);
  } finally {
    net.restore();
  }
});

test('BASECAMP_VAULT_ID يوجّه الرفع إلى مجلده دون البحث في أدوات المشروع', async () => {
  const net = stubNetwork();
  try {
    await generateAndSendFinancialReport(stubEnv({ BASECAMP_VAULT_ID: '555' }), 'quarterly', { renderPdf: fakePdf });
    const hrefs = net.calls.map((c) => c.href);
    assert.ok(!hrefs.some((h) => h.endsWith('/projects/2.json')));
    assert.ok(hrefs.some((h) => h.includes('/buckets/2/vaults/555/uploads.json')));
  } finally {
    net.restore();
  }
});

// ---------------------------------------------------------------------------
// ٣. تعذّر الملف
// ---------------------------------------------------------------------------

test('تعذّر الملف لا يمنع الرسالة، ويُذكر سببه في متنها', async () => {
  const net = stubNetwork();
  try {
    const result = await generateAndSendFinancialReport(stubEnv(), 'monthly'); // بلا BROWSER
    assert.match(result.fileError, /BROWSER/);
    assert.equal(result.fileUrl, null);
    const content = net.message().content;
    assert.match(content, /تعذّر إنشاء ملف PDF/);
    assert.match(content, /10\.00\u00A0ر\.س/, 'متن التقرير نُشر كاملاً');
    assert.ok(!net.calls.some((c) => c.href.includes('/attachments.json')), 'لا رفع بلا ملف');
  } finally {
    net.restore();
  }
});

// ---------------------------------------------------------------------------
// ٤. متن الملف — جداول من شكل وافق الفعلي
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { renderFinancialReportPdf } from '../src/lib/report_pdf_view.js';

const FIXTURE = JSON.parse(readFileSync(new URL('./fixtures/wafeq-q3-2026.json', import.meta.url), 'utf8'));
const pdfBody = (sections, extra = {}) =>
  renderFinancialReportPdf({
    kindLabel: 'ربعي',
    periodLabel: 'الربع 3 من 2026',
    after: '2026-07-01',
    before: '2026-09-30',
    currency: 'SAR',
    issuedOn: '2026-10-06',
    sections,
    ...extra,
  });

test('الأرباح والخسائر جدولٌ بأعمدة الأشهر ثم الإجمالي', () => {
  const html = pdfBody([{ title: 'الأرباح والخسائر', data: FIXTURE.profit_and_loss }]);
  assert.match(html, /<table class="fin">/);
  assert.match(html, /<th class="num">2026\/07<\/th><th class="num">2026\/08<\/th><th class="num">2026\/09<\/th><th class="num">الإجمالي<\/th>/);
  assert.match(html, /إجمالي الإيرادات/);
  assert.match(html, /<tr class="res">.*صافي الربح/);
});

test('ميزان المراجعة جدولٌ بالأرصدة الأربعة والإجمالي العام', () => {
  const html = pdfBody([{ title: 'ميزان المراجعة', data: FIXTURE.trial_balance }]);
  for (const h of ['الرصيد الافتتاحي', 'مدين', 'دائن', 'الرصيد الختامي']) {
    assert.match(html, new RegExp(`<th class="num">${h}</th>`));
  }
  assert.match(html, /إجمالي الأصول/);
});

test('المبلغ السالب: الرقم معزول LTR فتبقى الإشارة قبله، وله صنف لا لون وحده', () => {
  const html = pdfBody([{ title: 'الأرباح والخسائر', data: FIXTURE.profit_and_loss }]);
  assert.match(html, /<td class="num neg"><span dir="ltr">-565\.00<\/span>\u00A0ر\.س<\/td>/);
  assert.ok(!html.includes('⃁'), 'لا رمز ريال في المطبوع');
});

test('أكثر من ثلاثة أشهر: الإجمالي وحده، ويُقال ذلك', () => {
  const annual = structuredClone(FIXTURE.profit_and_loss);
  annual.columns = [...Array(12).keys()]
    .map((i) => ({ label: `M${i}`, id: `m${i}` }))
    .concat([{ label: 'Totals', id: 'row_totals' }]);
  const widen = (n) => {
    if (Array.isArray(n)) return n.forEach(widen);
    if (n && typeof n === 'object') {
      for (const [k, v] of Object.entries(n)) {
        if (k === 'values' && Array.isArray(v) && v.length === 4) n[k] = [v[0], ...Array(11).fill(0), v[3]];
        else widen(v);
      }
    }
  };
  widen(annual);
  const html = pdfBody([{ title: 'الأرباح والخسائر', data: annual }]);
  assert.match(html, /<th class="lbl">الحساب<\/th><th class="num">الإجمالي<\/th><\/tr>/);
  assert.match(html, /يُعرض إجمالي الفترة/);
});

test('القسم المتعذّر يُعلن في الملف، والشكل المجهول يُعرض بالعارض العام', () => {
  const html = pdfBody([
    { title: 'ميزان المراجعة', error: 'down' },
    { title: 'الأرباح والخسائر', data: { results: [{ account_name: 'أتعاب', amount: '9.00' }] } },
  ]);
  assert.match(html, /class="alert"><strong>تعذّر جلب هذا القسم:<\/strong> down/);
  assert.match(html, /9\.00\u00A0ر\.س/);
});

test('الترويسة: الشعار إن وُجد، والفترة، وتاريخ الإصدار', () => {
  const withMark = pdfBody([], { markDataUri: 'data:image/svg+xml;base64,AA==' });
  assert.match(withMark, /<img class="mark" src="data:image\/svg\+xml;base64,AA=="/);
  assert.ok(!pdfBody([]).includes('<img'), 'بلا شعار لا صورة مكسورة');
  assert.match(withMark, /2026\/07\/01/);
  assert.match(withMark, /تاريخ الإصدار .*2026\/10\/06/);
});
