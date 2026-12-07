// ============================================================================
// «اليوم» و«الشهر الحالي» بتوقيت الرياض في الخادم — src/lib/format.js
//
// العامل يعمل بتوقيت UTC. قبل هذا كانت الأيام تُحسب بـgetUTC* أو بإزاحة ثلاث
// ساعات تُكتب باليد، فيقع ما بعد التاسعة مساءً بتوقيت UTC في اليوم الخطأ.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatDateKey, formatMonth, DEFAULT_TIME_ZONE } from '../src/lib/format.js';
import { periodRange } from '../src/routes/reports.js';

test('التوقيت المعتمد هو الرياض، كما في naf-format', () => {
  assert.equal(DEFAULT_TIME_ZONE, 'Asia/Riyadh');
});

test('الحادية عشرة والنصف ليلاً بالرياض يومُها هو اليوم التالي في UTC', () => {
  // 2026-12-06T20:30Z = 23:30 بالرياض، و21:30Z = 00:30 من اليوم التالي.
  assert.equal(formatDateKey(new Date('2026-12-06T20:30:00Z')), '2026-12-06');
  assert.equal(formatDateKey(new Date('2026-12-06T21:30:00Z')), '2026-12-07');
});

test('رأس السنة بالرياض يتقدّم ثلاث ساعات على UTC', () => {
  assert.equal(formatDateKey(new Date('2026-12-31T21:30:00Z')), '2027-01-01');
  assert.equal(formatMonth(new Date('2026-12-31T21:30:00Z')), '2027/01');
  assert.equal(formatDateKey(Date.UTC(2026, 6, 26, 12)), '2026-07-26');
});

test('فترة التقرير تُحسب من شهر الرياض لا من شهر UTC', () => {
  // آخر ليلة في ديسمبر بتوقيت UTC، وهي يناير في الرياض: الشهر السابق ديسمبر.
  const r = periodRange('monthly', new Date('2026-12-31T22:00:00Z'));
  assert.equal(r.after, '2026-12-01');
  assert.equal(r.before, '2026-12-31');
});
