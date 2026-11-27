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

import { escapeHtml } from '../lib/format.js';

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
  /* قيم حرفيّة — استثناء الطباعة، انظر التعليق أعلى الدالة. */
  @page { size: A4; margin: 18mm 16mm; }
  html { background: oklch(1.0000 0 0); } /* --card */
  body {
    margin: 0;
    color: oklch(0.3211 0 0); /* --foreground */
    font-family: 'IBM Plex Sans Arabic', sans-serif;
    font-size: 11pt;
    line-height: 1.8;
    font-variant-numeric: tabular-nums;
  }
  h2 {
    font-size: 15pt;
    font-weight: 700;
    margin: 18pt 0 6pt;
    padding-block-end: 4pt;
    border-block-end: 1pt solid oklch(0.8853 0 0);
    break-after: avoid;
  }
  h2:first-child { font-size: 18pt; margin-block-start: 0; }
  h3 { font-size: 12pt; font-weight: 600; margin: 12pt 0 4pt; break-after: avoid; }
  p { margin: 4pt 0; }
  ul { margin: 2pt 0; padding-inline-start: 16pt; }
  li { margin: 2pt 0; break-inside: avoid; }
  strong { font-weight: 600; }
  hr { border: 0; border-block-start: 1pt solid oklch(0.8853 0 0); margin: 18pt 0 8pt; }
  em { font-style: normal; color: oklch(0.5250 0.0234 264.3637); /* --muted-foreground */ font-size: 9pt; }
  bdi { unicode-bidi: isolate; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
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
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    return pdf instanceof Uint8Array ? pdf : new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
