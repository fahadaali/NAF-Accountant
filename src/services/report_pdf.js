// ============================================================================
// ملف PDF للتقرير المالي — يُولَّد عبر Cloudflare Browser Rendering
// ============================================================================
//
// رسالة بيسكامب نصٌّ يُقرأ في المحادثة ويغرق تحت ما بعده. والتقرير المالي
// مستندٌ يُحفظ ويُطبع ويُرجع إليه، فيُرفع معه ملف PDF إلى «المستندات والملفات»
// في المشروع نفسه.
//
// لماذا متصفّح لا مكتبة PDF؟ مكتبات PDF في JavaScript لا تشكّل الحروف العربية:
// تخرج الحروف منفصلةً ومقلوبة الترتيب. والمتصفّح يشكّلها ويطبّق الاتجاه وعزل
// الأرقام (`<bdi>`) كما تفعل الواجهة تماماً.
//
// يتطلّب ربط `[browser]` في `wrangler.toml` (Workers Paid). وبلا الربط لا
// يتعطّل التقرير: تُنشر الرسالة النصية ويُذكر فيها وفي تنبيه المسؤولين أن
// الملف تعذّر.
// ============================================================================

import { escapeHtml } from '../lib/values.js';

/*
 * ═══ استثناء الطباعة (CLAUDE.md §١) ═══
 *
 * هذا المستند يُولَّد في متصفّح منفصل لا يحمّل ورقة أنماط المنصة، فلا يقرأ
 * `var(--…)`. ويبقى فاتحاً أيّاً كان وضع القارئ: تقرير مالي داكن يهدر الحبر.
 * فالقيم هنا حرفيّة بالضرورة، محصورة في هذه الدالة وحدها، ولا تتسرّب إلى
 * الواجهة. وهي نسخة قيم الوضع الفاتح في `frontend/src/naf-theme.css`
 * (--card، --foreground، --border، --muted-foreground) — تُحدَّث معها.
 *
 * الخط هو خطّ المنصة الوحيد (IBM Plex Sans Arabic) بالأوزان الأربعة المعتمدة،
 * يُحمَّل من Google Fonts لأن المتصفّح المنفصل لا يبلغ أصول اللوحة المحميّة.
 * والمبالغ تصل من العارض بصيغة «ر.س» لا بالرمز — ملف PDF قد يُفتح ببرنامج
 * لا يحمّل خطّ الرمز (CLAUDE.md §٨).
 */
export function buildReportDocument({ title, bodyHtml }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=block" rel="stylesheet">
<style>
  /* قيم حرفيّة — استثناء الطباعة، انظر التعليق أعلى الدالة.
     النسخ من الوضع الفاتح في naf-theme.css (naf-ui v2.16.0):
       --card                oklch(0.9950 0.0010 250.0000)
       --foreground          oklch(0.2350 0.0120 260.0000)
       --muted / --secondary oklch(0.9550 0.0030 250.0000)   صفّ المجموعة، وخلفية صفّ العناوين
       --muted-foreground    oklch(0.5000 0.0120 260.0000)
       --border              oklch(0.8700 0.0040 250.0000)
       --primary             oklch(0.3000 0.0350 255.0000)   لون المستند الوحيد: خطّ الترويسة وخطّ صفّ العناوين
       --primary-soft        color-mix(--primary 14%, --card)  صفّ النتيجة
       --destructive-strong  oklch(0.5430 0.2078 25.3313)   المبلغ السالب (مع إشارته)
       --destructive-soft    color-mix(--destructive 14%, --card)
     والتمييز في المستند ‎--primary‎ لا ‎--emphasis‎ ولا ‎--mark-*‎ (CLAUDE.md §١). */
  @page { size: A4; margin: 16mm 14mm 18mm; }
  html { background: oklch(0.9950 0.0010 250.0000); }
  body {
    margin: 0;
    color: oklch(0.2350 0.0120 260.0000);
    font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; /* عائلة البريد — CLAUDE.md §١ */
    font-size: 10pt;
    line-height: 1.7;
    font-variant-numeric: tabular-nums;
  }
  bdi { unicode-bidi: isolate; }

  .doc-head {
    display: flex;
    align-items: center;
    gap: 12pt;
    padding-block-end: 10pt;
    margin-block-end: 14pt;
    border-block-end: 2pt solid oklch(0.3000 0.0350 255.0000);
  }
  .mark { width: 46pt; height: 46pt; flex: none; }
  .org { font-size: 9pt; font-weight: 500; color: oklch(0.5000 0.0120 260.0000); }
  h1 { font-size: 18pt; font-weight: 700; margin: 0; line-height: 1.5; }
  .period { font-size: 10pt; color: oklch(0.5000 0.0120 260.0000); }

  section { margin-block-end: 16pt; }
  h2 { font-size: 13pt; font-weight: 700; margin: 0 0 6pt; break-after: avoid; }
  h3 { font-size: 11pt; font-weight: 600; margin: 8pt 0 4pt; }

  table.fin { width: 100%; border-collapse: collapse; font-size: 9pt; }
  table.fin thead { display: table-header-group; } /* الرأس يتكرّر في كل صفحة */
  table.fin th {
    font-weight: 600;
    background: oklch(0.9550 0.0030 250.0000);
    border-block-end: 1pt solid oklch(0.3000 0.0350 255.0000);
    padding: 5pt 6pt;
  }
  table.fin td { padding: 3pt 6pt; border-block-end: 0.5pt solid oklch(0.8700 0.0040 250.0000); vertical-align: top; }
  table.fin tr { break-inside: avoid; }
  /* عنوان المجموعة لا يبقى وحده أسفل الصفحة وبنوده في التالية. */
  tr.grp { break-after: avoid; }
  h2 { break-after: avoid; }
  .lbl { text-align: start; }
  .num { text-align: end; white-space: nowrap; width: 1%; }
  .d1 { padding-inline-start: 14pt; }
  .d2 { padding-inline-start: 24pt; }
  .d3, .d4 { padding-inline-start: 34pt; }
  tr.grp td {
    font-weight: 700;
    padding-block-start: 8pt;
    background: oklch(0.9550 0.0030 250.0000);
  }
  tr.grp2 td { font-weight: 600; background: none; }
  tr.sub td { font-weight: 600; border-block-start: 1pt solid oklch(0.8700 0.0040 250.0000); }
  tr.res td {
    font-weight: 700;
    background: color-mix(in oklab, oklch(0.3000 0.0350 255.0000) 14%, oklch(0.9950 0.0010 250.0000));
    border-block: 1pt solid oklch(0.8700 0.0040 250.0000);
  }
  td.neg { color: oklch(0.5430 0.2078 25.3313); }

  .alert {
    padding: 6pt 10pt;
    border-inline-start: 3pt solid oklch(0.5430 0.2078 25.3313);
    background: color-mix(in oklab, oklch(0.5930 0.2078 25.3313) 14%, oklch(0.9950 0.0010 250.0000));
  }
  .note { font-size: 8.5pt; color: oklch(0.5000 0.0120 260.0000); margin: 4pt 0 0; }
  /* العارض العام (شكل غير معروف): العنوان من عنده. */
  .plain ul { margin: 2pt 0; padding-inline-start: 16pt; }
  .plain li { margin: 2pt 0; break-inside: avoid; }
  p { margin: 4pt 0; }

  .doc-foot {
    margin-block-start: 18pt;
    padding-block-start: 6pt;
    border-block-start: 0.5pt solid oklch(0.8700 0.0040 250.0000);
    font-size: 8pt;
    color: oklch(0.5000 0.0120 260.0000);
  }
  .doc-foot p { margin: 0; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

const PAGE_FOOTER =
  '<div dir="ltr" style="width:100%;text-align:center;font-size:8pt;color:oklch(0.5000 0.0120 260.0000);' +
  'font-family:\'IBM Plex Sans Arabic\', Tahoma, Arial, sans-serif;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>';

/**
 * شعار ناف من أصول اللوحة نفسها (ASSETS)، صورةً مضمّنة في المستند.
 * لا يُعدَّل الأصل ولا يُنسخ إلى الكود — يُقرأ كما هو. وتعذّره لا يمنع الملف:
 * يخرج بلا شعار.
 * @returns {Promise<string|null>} data URI أو null.
 */
export async function loadMarkDataUri(env) {
  if (!env.ASSETS) return null;
  try {
    const res = await env.ASSETS.fetch(new Request('https://assets.local/brand/naf-mark.svg'));
    if (!res.ok) return null;
    const svg = await res.text();
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(svg)));
    return `data:image/svg+xml;base64,${b64}`;
  } catch (_) {
    return null;
  }
}

/**
 * تحويل مستند HTML إلى PDF عبر ربط المتصفّح.
 *
 * @param {object} env
 * @param {string} html  مستند كامل من `buildReportDocument`.
 * @param {object} [deps] للاختبار: `launch(binding)` بديلاً عن puppeteer.
 * @returns {Promise<Uint8Array>}
 */
export async function renderReportPdf(env, html, deps = {}) {
  if (!env.BROWSER) {
    throw new Error(
      'ربط المتصفّح BROWSER غير مُعدّ. فعّل Browser Rendering للحساب وأضِف [browser] إلى wrangler.toml.'
    );
  }

  // استيراد مؤجَّل: الحزمة لا تُحمَّل إلا حين يُطلب الملف فعلاً.
  const launch =
    deps.launch || (async (binding) => (await import('@cloudflare/puppeteer')).default.launch(binding));

  const browser = await launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    // لا يُطبع قبل تحميل الخط — وإلا خرج الملف بخطّ بديل.
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      // رقم الصفحة من مجموعها في الهامش السفلي. القالب يُرسم خارج المستند
      // فلا يرث أنماطه — قيمه حرفيّة كبقية المستند، والرقمان معزولان LTR.
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: PAGE_FOOTER,
    });
    return pdf instanceof Uint8Array ? pdf : new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
