// ============================================================================
// ما تأخذه المنصة من مركز الهوية بعد الدخول — شريط المنصات والمظهر.
//
// العقدان في سجلّ ناف: `registry/naf/ui/naf-rail.md` و`naf-appearance.md`.
// متصفّح المنصة يطلب خادم المنصة، وخادم المنصة يطلب المركز بمعرّفها وسرّها
// (`Authorization: Basic`). لا يطلب المتصفّح المركز مباشرةً: المنصات على
// أصولٍ مختلفة، وسفاري يحجب الكوكيز بين المواقع. والسرّ لا يغادر الخادم.
//
// المعرّف `sub` هو `user.id` الذي يحقنه وسيط الدخول الموحّد (معرّف العضو في
// المركز). ولا يقبل أيٌّ من المسارات `sub` من المتصفّح: القارئ يقرأ ويكتب
// مظهره هو وحده.
// ============================================================================

import { Hono } from 'hono';

const hub = new Hono();

/** المهلة على كل نداء للمركز — شاشةٌ لا تنتظر شبكةً متعثّرة. */
const TIMEOUT_MS = 5000;

const THEMES = new Set(['system', 'light', 'dark']);

function issuer(env) {
  return String(env.AUTH_ISSUER || '').replace(/\/+$/, '');
}

function basicAuth(env) {
  return `Basic ${btoa(`${env.PLATFORM_ID}:${env.AUTH_CLIENT_SECRET}`)}`;
}

/** نداءٌ إلى المركز، أو `null` حين لا مركز مضبوطاً أو لا سرّ. */
async function callHub(env, path, init = {}) {
  if (!issuer(env) || !env.PLATFORM_ID || !env.AUTH_CLIENT_SECRET) return null;
  return fetch(`${issuer(env)}${path}`, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: basicAuth(env) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

// ---- شريط المنصات: GET /api/rail ----
// إن فشل الطلب يُرسم الشريط بأوّله وآخره وحدهما (naf-rail.md): قائمةٌ فارغة،
// لا قائمةٌ تخترعها المنصة ولا نسخةٌ محفوظة تعوّض بها.
hub.get('/rail', async (c) => {
  const user = c.get('user');
  if (!user?.id) return c.json({ ok: false, error: 'unauthorized' }, 401);
  try {
    const res = await callHub(c.env, `/api/rail?sub=${encodeURIComponent(user.id)}`);
    if (!res || !res.ok) {
      if (res) console.warn('rail_unavailable', res.status);
      return c.json({ ok: true, platforms: [], currentId: c.env.PLATFORM_ID ?? null });
    }
    const body = await res.json();
    const platforms = Array.isArray(body?.platforms) ? body.platforms : [];
    return c.json({ ok: true, platforms, currentId: c.env.PLATFORM_ID ?? null });
  } catch (e) {
    console.warn('rail_unavailable', e?.name || e);
    return c.json({ ok: true, platforms: [], currentId: c.env.PLATFORM_ID ?? null });
  }
});

// ---- المظهر: GET /api/appearance ----
// السجلّ كما يعيده المركز، والواجهة تمرّره إلى `parseAppearance`. وعند تعذّر
// المركز يُردّ ٥٠٢ فتبقى الواجهة على ما طبّقه سكربت الإقلاع.
hub.get('/appearance', async (c) => {
  const user = c.get('user');
  if (!user?.id) return c.json({ ok: false, error: 'unauthorized' }, 401);
  try {
    const res = await callHub(c.env, `/api/appearance?sub=${encodeURIComponent(user.id)}`);
    if (!res || !res.ok) return c.json({ ok: false, error: 'appearance_unavailable' }, 502);
    // الردّ في غلاف { appearance } — السجلّ داخله (naf-appearance.md).
    const body = await res.json();
    const record = body && typeof body.appearance === 'object' ? body.appearance : null;
    if (!record) return c.json({ ok: false, error: 'appearance_unavailable' }, 502);
    return c.json({ ok: true, appearance: record });
  } catch (e) {
    console.warn('appearance_unavailable', e?.name || e);
    return c.json({ ok: false, error: 'appearance_unavailable' }, 502);
  }
});

// ---- المظهر: PUT /api/appearance ----
// المنصة تكتب الوضع وحده؛ الزجاج والخلفية وحركتها يكتبها المركز وحده.
hub.put('/appearance', async (c) => {
  const user = c.get('user');
  if (!user?.id) return c.json({ ok: false, error: 'unauthorized' }, 401);
  const body = await c.req.json().catch(() => null);
  const theme = body?.theme;
  if (!THEMES.has(theme)) return c.json({ ok: false, error: 'invalid_body' }, 400);
  try {
    const res = await callHub(c.env, '/api/appearance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sub: user.id, theme }),
    });
    if (!res || !res.ok) return c.json({ ok: false, error: 'appearance_unavailable' }, 502);
    return c.json({ ok: true });
  } catch (e) {
    console.warn('appearance_unavailable', e?.name || e);
    return c.json({ ok: false, error: 'appearance_unavailable' }, 502);
  }
});

export default hub;
