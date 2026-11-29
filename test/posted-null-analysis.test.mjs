// ============================================================================
// صفّ مُرحّل بلا تحليل (`processed_json` فارغ) — بلا شبكة.
//   npm run check:routes
//
// مسار اختيار جهة الاتصال كان يرحّل صفّ الجواب دون أن يحفظ فيه التحليل،
// فتفشل كلّ عملية تالية من اليوم نفسه عند كشف التكرار:
//   «Cannot read properties of null (reading 'type')»
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { findSimilarPostedToday } from '../src/lib/db.js';
import { processTelegramUpdate } from '../src/lib/processor.js';

const CHAT = 5151;

/** D1 مصغّر يعيد صفوف كشف التكرار كما هي. */
function rowsDb(rows) {
  const stmt = { all: async () => ({ results: rows }) };
  return { prepare: () => ({ ...stmt, bind: () => stmt }) };
}

const bill = {
  type: 'purchase_bill',
  date: '2026-11-29',
  contact_name: 'مورّد',
  currency: 'SAR',
  summary: 'أدوات',
  bill: { line_items: [{ account_code: '5100', amount: 100 }], vat_percent: 15 },
};

test('كشف التكرار يتخطّى صفّاً مُرحّلاً بلا تحليل ولا يفشل', async () => {
  const db = rowsDb([
    { id: 1, wafeq_draft_id: 'bill_1', processed_json: null },
    { id: 2, wafeq_draft_id: 'bill_2', processed_json: 'null' },
    { id: 3, wafeq_draft_id: 'bill_3', processed_json: JSON.stringify(bill) },
  ]);
  const dup = await findSimilarPostedToday(db, CHAT, {
    type: 'purchase_bill',
    total: 100,
    currency: 'SAR',
    contactName: 'مورّد',
    date: '2026-11-29',
  });
  assert.equal(dup?.wafeqId, 'bill_3', 'الصفّ السليم بعد الفارغين ما زال يُكتشف');
});

test('جواب اختيار جهة الاتصال يحفظ التحليل في الصفّ الذي يُرحَّل', async () => {
  const updates = [];
  const pending = {
    kind: 'contact_choice',
    analyzed: bill,
    candidates: [{ id: 'contact_9', name: 'مورّد' }],
    mediaR2Key: null,
    mediaType: null,
  };
  const handle = (sql, args) => ({
    async run() {
      if (sql.includes('UPDATE transactions')) updates.push(args);
      return { meta: { changes: 1, last_row_id: 777 } };
    },
    async first() {
      if (sql.includes('FROM conversation_state')) {
        return { pending_json: JSON.stringify(pending), updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') };
      }
      return null;
    },
    async all() {
      return { results: [] };
    },
  });
  const DB = { prepare: (sql) => Object.assign(handle(sql, []), { bind: (...a) => handle(sql, a) }) };

  // كلّ طلب شبكة يفشل: يكفي أن نرى ما كُتب في الصفّ قبل الترحيل.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 500 });
  try {
    await processTelegramUpdate(
      { DB, TELEGRAM_BOT_TOKEN: 't', WAFEQ_API_KEY: 'w' },
      { update_id: 1, message: { message_id: 2, date: 1795000000, chat: { id: CHAT, type: 'private' }, text: '1' } }
    );
  } finally {
    globalThis.fetch = realFetch;
  }

  const saved = updates.find((args) => args.includes(JSON.stringify(bill)) && args.includes(777));
  assert.ok(saved, 'صفّ الجواب (777) يحمل التحليل قبل الترحيل');
});
