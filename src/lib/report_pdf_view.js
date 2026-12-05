// ============================================================================
// متن ملف PDF للتقرير المالي — جداول لا قوائم
// ============================================================================
//
// رسالة بيسكامب تُنقّى من الجداول، فعارضُها يكتب كل حساب سطراً واحداً. والملف
// المطبوع لا قيد عليه: المحاسب يقرأ المبالغ في عمود، ويقارن الأشهر جنباً إلى
// جنب، ويرى المجموع تحت ما جمعه.
//
// القراءة من `wafeq_report_view.js` نفسه — شكلُ وافق يُفهم في موضع واحد.
// والقاعدة واحدة: لا رقم يُحتسب هنا. المجموع ما أرسلته وافق في `summary`،
// والإجمالي عمود الإجماليات في ردّها. وما لا يطابق شكلاً معروفاً يُعرض
// بالعارض العام كما في الرسالة — لا يضيع قسم.
// ============================================================================

import { escapeHtml, formatCurrency, formatDate, formatSar, formatUsd, isolate } from './format.js';
import { renderSection } from './report_render.js';
import {
  BALANCE_FIELDS,
  GROUP_TERMS,
  RESULT_GROUPS,
  childLines,
  groupCode,
  hasBalances,
  hasText,
  isObj,
  lineLabel,
  ownValues,
  readColumns,
  text,
} from './wafeq_report_view.js';

const MAX_DEPTH = 8;
/* أكثر من ثلاثة أعمدة زمنية لا تتّسع في صفحة A4 بمبالغ مقروءة — التقرير
   السنوي اثنا عشر شهراً. فيُعرض إجمالي الفترة، ويُقال ذلك تحت الجدول. */
const MAX_PERIOD_COLUMNS = 3;

/**
 * خلية مبلغ: «-565.00 ر.س».
 *
 * لا `formatMoney` هنا: عزلُها «أول حرف قويّ» يجعل المبلغ كلَّه يميني الاتجاه
 * لأن «ر.س» أول حرف قويّ فيه، فتنتقل إشارة السالب إلى طرف الرقم الآخر
 * (565.00-). فالرقم يُعزل وحده يساري الاتجاه، ثم تليه العملة. والسالب يحمل
 * إشارته ولونه معاً — لا يُعرف باللون وحده.
 */
function moneyCell(value, currency) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '<td class="num"></td>';
  }
  const neg = Number(value) < 0 ? ' neg' : '';
  // الصيغة من naf-format وحدها (formatSar / formatUsd / formatCurrency)، ثم
  // يُعزل الرقم بإشارته يساريّاً — لا يُكتب «ر.س» بعد formatAmount يدوياً.
  const code = String(currency || 'SAR').toUpperCase();
  const text = code === 'SAR' ? formatSar(value) : code === 'USD' ? formatUsd(value) : formatCurrency(value, code);
  const html = escapeHtml(text).replace(/^(-?[\d,.]+)/, '<span dir="ltr">$1</span>');
  return `<td class="num${neg}">${html}</td>`;
}

const labelCell = (html, depth = 0) => `<td class="lbl d${Math.min(depth, 4)}">${html}</td>`;

// ---------------------------------------------------------------------------
// الأرباح والخسائر
// ---------------------------------------------------------------------------

function profitAndLossTable(data, currency) {
  const columns = readColumns(data);
  if (!columns) return '';

  const valuesOf = (node) => ownValues(node, columns.count) || ownValues(node.summary, columns.count);
  const isLine = (node) => (hasText(node.label) || hasText(node.name)) && valuesOf(node) !== null;
  const groups = childLines(data, isLine);
  if (groups.length === 0) return '';

  // أيّ الأعمدة تُعرض: الأشهر ثم الإجمالي، أو الإجمالي وحده.
  const periodIdx = [...Array(columns.count).keys()].filter((i) => i !== columns.totalIndex);
  const hasTotal = columns.totalIndex !== -1;
  let shown;
  let note = '';
  if (!hasTotal) {
    shown = periodIdx.map((i) => ({ i, title: columns.titles[i] }));
  } else if (periodIdx.length <= 1) {
    shown = [{ i: columns.totalIndex, title: 'المبلغ' }];
  } else if (periodIdx.length <= MAX_PERIOD_COLUMNS) {
    shown = [
      ...periodIdx.map((i) => ({ i, title: columns.titles[i] })),
      { i: columns.totalIndex, title: 'الإجمالي' },
    ];
  } else {
    shown = [{ i: columns.totalIndex, title: 'الإجمالي' }];
    note = `<p class="note">يُعرض إجمالي الفترة. والتوزيع على ${isolate(
      periodIdx.length
    )} شهراً في تقرير الأرباح والخسائر في وافق.</p>`;
  }

  const cells = (values) => shown.map(({ i }) => moneyCell(values[i], currency)).join('');
  const span = shown.length + 1;

  const accountRows = (lines, depth) => {
    if (depth > MAX_DEPTH) return '';
    return lines
      .map(
        (line) =>
          `<tr>${labelCell(text(lineLabel(line)), depth + 1)}${cells(valuesOf(line))}</tr>` +
          accountRows(childLines(line, isLine), depth + 1)
      )
      .join('');
  };

  const body = groups
    .map((group) => {
      const code = groupCode(group);
      const term = GROUP_TERMS[code];
      const values = valuesOf(group);
      const title = term ? term.title : text(lineLabel(group));
      const accounts = childLines(group, isLine);

      if (accounts.length === 0) {
        if (!RESULT_GROUPS.has(code) && values.every((v) => v === 0)) return '';
        const cls = RESULT_GROUPS.has(code) ? 'res' : 'sub';
        return `<tr class="${cls}">${labelCell(title)}${cells(values)}</tr>`;
      }

      const summaryLabel = isObj(group.summary) && hasText(group.summary.label) ? group.summary.label : '';
      const totalTitle = term && term.total ? term.total : text(summaryLabel || lineLabel(group));
      return (
        `<tr class="grp"><td colspan="${span}">${title}</td></tr>` +
        accountRows(accounts, 0) +
        `<tr class="sub">${labelCell(totalTitle)}${cells(values)}</tr>`
      );
    })
    .join('');

  const head = `<tr><th class="lbl">الحساب</th>${shown
    .map(({ title }) => `<th class="num">${title}</th>`)
    .join('')}</tr>`;

  return `<table class="fin"><thead>${head}</thead><tbody>${body}</tbody></table>${note}`;
}

// ---------------------------------------------------------------------------
// ميزان المراجعة
// ---------------------------------------------------------------------------

function trialBalanceTable(data, currency) {
  const isLine = (node) =>
    (hasText(node.label) || hasText(node.name)) && (hasBalances(node) || hasBalances(node.summary));
  const groups = childLines(data, isLine);
  if (groups.length === 0) return '';

  const isGroup = (node) => hasBalances(node.summary);
  const span = BALANCE_FIELDS.length + 1;
  const cells = (node) =>
    BALANCE_FIELDS.map(([key]) => {
      const raw = node[key];
      return moneyCell(raw === undefined || raw === null || raw === '' ? null : Number(raw), currency);
    }).join('');
  const titleOf = (node) => {
    const term = GROUP_TERMS[groupCode(node)];
    return term ? term.title : text(lineLabel(node));
  };
  const totalTitleOf = (node) => {
    const term = GROUP_TERMS[groupCode(node)];
    if (term && term.total) return term.total;
    const label = isObj(node.summary) && hasText(node.summary.label) ? node.summary.label : lineLabel(node);
    return text(label);
  };

  const accountRows = (lines, depth) => {
    if (depth > MAX_DEPTH) return '';
    return lines
      .map(
        (line) =>
          `<tr>${labelCell(text(lineLabel(line)), depth + 1)}${cells(line)}</tr>` +
          accountRows(childLines(line, isLine), depth + 1)
      )
      .join('');
  };

  const groupRows = (group, depth, showTotal, parentTitle) => {
    const children = childLines(group, isLine);
    const subgroups = children.filter(isGroup);
    const accounts = children.filter((child) => !isGroup(child));
    const showSubtotals = subgroups.length > 1 || accounts.length > 0;
    const title = titleOf(group);

    let html = title === parentTitle ? '' : `<tr class="grp${depth ? ' grp2' : ''}"><td colspan="${span}">${title}</td></tr>`;
    html += accountRows(accounts, depth);
    html += subgroups.map((sub) => groupRows(sub, depth + 1, showSubtotals, title)).join('');
    const totals = hasBalances(group.summary) ? group.summary : null;
    if (totals && showTotal) {
      html += `<tr class="sub">${labelCell(totalTitleOf(group), depth)}${cells(totals)}</tr>`;
    }
    return html;
  };

  let body = groups.map((group) => groupRows(group, 0, true)).join('');

  const summary = isObj(data.summary) ? data.summary : null;
  const grand = summary && hasBalances(summary.totals) ? summary.totals : hasBalances(summary) ? summary : null;
  if (grand) body += `<tr class="res">${labelCell('الإجمالي')}${cells(grand)}</tr>`;

  const head = `<tr><th class="lbl">الحساب</th>${BALANCE_FIELDS.map(
    ([, title]) => `<th class="num">${title}</th>`
  ).join('')}</tr>`;

  return `<table class="fin"><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

// ---------------------------------------------------------------------------

function sectionHtml(section, currency, period) {
  const title = `<h2>${escapeHtml(section.title)}</h2>`;
  if (section.error) {
    return `<section>${title}<div class="alert"><strong>تعذّر جلب هذا القسم:</strong> ${escapeHtml(
      section.error
    )}</div></section>`;
  }
  const data = section.data;
  let table = '';
  if (isObj(data)) {
    table = Array.isArray(data.columns) ? profitAndLossTable(data, currency) : trialBalanceTable(data, currency);
  }
  if (table) return `<section>${title}${table}</section>`;
  // شكلٌ غير معروف أو لا حركة: العارض العام كما في الرسالة.
  return `<section class="plain">${renderSection(section.title, section, currency, period)}</section>`;
}

/**
 * متن ملف PDF كاملاً (يُلفّ في `buildReportDocument`).
 *
 * @param {object} opts
 * @param {string} opts.kindLabel    شهري | ربعي | سنوي.
 * @param {string} opts.periodLabel
 * @param {string} opts.after
 * @param {string} opts.before
 * @param {string} opts.currency
 * @param {Array}  opts.sections     كما في `renderFinancialReport`.
 * @param {string} opts.issuedOn     تاريخ الإصدار YYYY-MM-DD.
 * @param {string} [opts.markDataUri] شعار ناف — يُحذف السطر بدونه.
 */
export function renderFinancialReportPdf({
  kindLabel,
  periodLabel,
  after,
  before,
  currency,
  sections,
  issuedOn,
  markDataUri,
}) {
  const range = `الفترة من ${isolate(formatDate(after) || after)} إلى ${isolate(formatDate(before) || before)}`;
  const mark = markDataUri ? `<img class="mark" src="${escapeHtml(markDataUri)}" alt="">` : '';

  const header =
    `<header class="doc-head">${mark}<div class="head-text">` +
    `<div class="org">ناف القانونية</div>` +
    `<h1>التقرير المالي (${escapeHtml(kindLabel)})</h1>` +
    `<div class="period">${escapeHtml(periodLabel)} · ${range}</div>` +
    `</div></header>`;

  const body = (sections || []).map((s) => sectionHtml(s, currency, { after, before })).join('');

  const footer =
    `<footer class="doc-foot"><p>تقرير ${escapeHtml(kindLabel)} آلي — الأرقام كما وردت من وافق ` +
    `دون احتساب أو تعديل.</p>` +
    (issuedOn ? `<p>تاريخ الإصدار ${isolate(formatDate(issuedOn) || issuedOn)}</p>` : '') +
    `</footer>`;

  return `${header}${body}${footer}`;
}
