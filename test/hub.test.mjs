// ============================================================================
// شريط المنصات والمظهر من المركز — src/routes/hub.js
//   npm run check:routes
//
// العقدان في سجلّ ناف: naf-rail.md وnaf-appearance.md. يُفحص هنا ما تعده
// المنصة: الطلب يذهب إلى المركز بمعرّف المنصة وسرّها، وبـ`sub` من الجلسة لا
// من المتصفّح، وتعذّرُ المركز لا يكسر الشاشة.
// ============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

import hubRoute from '../src/routes/hub.js';
import { requireWriter } from '../src/auth/middleware.js';

const ENV = {
  AUTH_ISSUER: 'https://hub.test/',
  PLATFORM_ID: 'NAF-Accountant',
  AUTH_CLIENT_SECRET: 's3cret',
};

function buildApp(user) {
  const app = new Hono();
  app.use('*', async (c, next) => {
    if (user) c.set('user', user);
    await next();
  });
  app.use('*', requireWriter);
  app.route('/api', hubRoute);
  return app;
}

function call(user, path, init = {}) {
  return buildApp(user).fetch(new Request(`https://naf.test${path}`, init), ENV, {
    waitUntil() {},
    passThroughOnException() {},
  });
}

/** يستبدل fetch العام بمسجّلٍ يردّ بما يُعطى، ويعيد ما سُجّل. */
function mockFetch(respond) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return respond(String(url), init);
  };
  return { calls, restore: () => { globalThis.fetch = original; } };
}

const MEMBER = { id: 'sub-123', role: 'editor' };
const VIEWER = { id: 'sub-456', role: 'viewer' };
const EXPECTED_AUTH = `Basic ${btoa('NAF-Accountant:s3cret')}`;

test('الشريط: يطلب المركز بسرّ المنصة وبـsub الجلسة، ويمرّر القائمة كما هي', async () => {
  const platforms = [{ id: 'NAF-Accountant', name: 'محاسب ناف', icon: 'calculator', href: 'https://hub.test/go/NAF-Accountant' }];
  const m = mockFetch(() => Response.json({ platforms }));
  try {
    const res = await call(MEMBER, '/api/rail?sub=someone-else');
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.platforms, platforms);
    assert.equal(body.currentId, 'NAF-Accountant');
    assert.equal(m.calls.length, 1);
    assert.equal(m.calls[0].url, 'https://hub.test/api/rail?sub=sub-123');
    assert.equal(m.calls[0].init.headers.Authorization, EXPECTED_AUTH);
  } finally {
    m.restore();
  }
});

test('الشريط: تعذّر المركز يعطي قائمةً فارغة لا خطأ', async () => {
  const m = mockFetch(() => new Response('down', { status: 503 }));
  try {
    const res = await call(MEMBER, '/api/rail');
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).platforms, []);
  } finally {
    m.restore();
  }
});

test('المظهر: القراءة تعيد سجلّ المركز', async () => {
  const record = { theme: 'dark', glass: 'medium', backdrop: 'mint', motion: true };
  // المركز يردّ السجلّ داخل غلاف { appearance } — naf-appearance.md.
  const m = mockFetch(() => Response.json({ appearance: record }));
  try {
    const res = await call(MEMBER, '/api/appearance');
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).appearance, record);
    assert.equal(m.calls[0].url, 'https://hub.test/api/appearance?sub=sub-123');
  } finally {
    m.restore();
  }
});

test('المظهر: الكتابة ترسل الوضع وحده مع sub الجلسة', async () => {
  const m = mockFetch(() => Response.json({ ok: true }));
  try {
    const res = await call(MEMBER, '/api/appearance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: 'light', sub: 'someone-else', glass: 'clear' }),
    });
    assert.equal(res.status, 200);
    assert.equal(m.calls[0].init.method, 'PUT');
    assert.deepEqual(JSON.parse(m.calls[0].init.body), { sub: 'sub-123', theme: 'light' });
  } finally {
    m.restore();
  }
});

test('المظهر: وضعٌ غير معروف يُردّ ٤٠٠ ولا يصل المركز', async () => {
  const m = mockFetch(() => Response.json({ ok: true }));
  try {
    const res = await call(MEMBER, '/api/appearance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: 'sepia' }),
    });
    assert.equal(res.status, 400);
    assert.equal(m.calls.length, 0);
  } finally {
    m.restore();
  }
});

test('المظهر: القارئ (viewer) يكتب وضعه — اختيارٌ لنفسه لا كتابةٌ في بيانات المنصة', async () => {
  const m = mockFetch(() => Response.json({ ok: true }));
  try {
    const res = await call(VIEWER, '/api/appearance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: 'dark' }),
    });
    assert.equal(res.status, 200);
  } finally {
    m.restore();
  }
});

test('بلا عضو في الجلسة: ٤٠١ ولا نداء للمركز', async () => {
  const m = mockFetch(() => Response.json({}));
  try {
    assert.equal((await call(null, '/api/rail')).status, 401);
    assert.equal((await call(null, '/api/appearance')).status, 401);
    assert.equal(m.calls.length, 0);
  } finally {
    m.restore();
  }
});
