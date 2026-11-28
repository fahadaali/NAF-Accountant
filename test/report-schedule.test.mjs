// ============================================================================
// موعد التقارير المالية — مهلة الإقفال.
//   npm run check:routes
//
// التقرير يُسحب بعد مضيّ REPORT_DELAY_DAYS يوماً كاملاً من بداية الشهر،
// والفترة التي يغطّيها تبقى الشهر/الربع السابق كاملاً. القيمة مكتوبة في
// موضعين (الكود و wrangler.toml) — هذا الاختبار يمنع افتراقهما.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { REPORT_CRON, REPORT_DELAY_DAYS, periodRange } from '../src/routes/reports.js';

test('مهلة الإقفال خمسة أيام على الأقل', () => {
  assert.ok(REPORT_DELAY_DAYS >= 5);
  const day = Number(REPORT_CRON.split(' ')[2]);
  assert.ok(day > REPORT_DELAY_DAYS, 'يوم التشغيل بعد انقضاء المهلة');
});

test('wrangler.toml يجدول التقرير المالي بنفس REPORT_CRON', () => {
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const line = toml.split('\n').find((l) => l.trim().startsWith('crons'));
  assert.ok(line.includes(`"${REPORT_CRON}"`), `crons يجب أن يتضمّن ${REPORT_CRON}`);
  assert.ok(!line.includes('"0 7 1 * *"'), 'لا جدولة قديمة أول الشهر');
});

test('index.js يوجّه REPORT_CRON إلى التقارير المالية', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /case REPORT_CRON:/);
});

test('التشغيل يوم 6 لا يغيّر الفترة: الشهر السابق كاملاً', () => {
  const r = periodRange('monthly', new Date(Date.UTC(2026, 10, 6, 7)));
  assert.equal(r.after, '2026-10-01');
  assert.equal(r.before, '2026-10-31');
});

test('التشغيل يوم 6 من أول شهر في الربع: الربع السابق كاملاً', () => {
  const r = periodRange('quarterly', new Date(Date.UTC(2026, 9, 6, 7)));
  assert.equal(r.after, '2026-07-01');
  assert.equal(r.before, '2026-09-30');
  const j = periodRange('quarterly', new Date(Date.UTC(2027, 0, 6, 7)));
  assert.equal(j.after, '2026-10-01');
  assert.equal(j.before, '2026-12-31');
});

test('التشغيل يوم 6 يناير: السنة السابقة كاملة', () => {
  const r = periodRange('annual', new Date(Date.UTC(2027, 0, 6, 7)));
  assert.equal(r.after, '2026-01-01');
  assert.equal(r.before, '2026-12-31');
});
