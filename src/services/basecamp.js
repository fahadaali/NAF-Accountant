// ============================================================================
// خدمة بيسكامب (Basecamp 3 API) — إرسال التقارير مع تجديد التوكن عند الحاجة
// ============================================================================
//
// توكن الوصول (Access Token) في بيسكامب صالح لأسبوعين. لذلك نستخدمه مباشرة،
// ولا نجدّده إلا إذا انتهى (رد 401) — وهذا أكثر متانة من التجديد في كل مرة.
//
// المتغيرات (تُضاف من لوحة Cloudflare بنوع Secret):
//   BASECAMP_TOKEN            (توكن الوصول الحالي — يُستخدم مباشرة)
//   للتجديد التلقائي عند انتهائه:
//     BASECAMP_CLIENT_ID
//     BASECAMP_CLIENT_SECRET
//     BASECAMP_REFRESH_TOKEN
//   وفي كل الأحوال:
//     BASECAMP_ACCOUNT_ID
//     BASECAMP_PROJECT_ID
//     BASECAMP_MESSAGE_BOARD_ID
//   اختياري:
//     BASECAMP_VAULT_ID   مجلد بعينه في «المستندات والملفات» لملفات التقارير.
//                         بلا ضبطه تُرفع إلى المجلد الجذر للمشروع نفسه.
// ============================================================================
import { briefApiError } from '../lib/http.js';


const LAUNCHPAD_TOKEN_URL = 'https://launchpad.37signals.com/authorization/token';
const USER_AGENT = 'NAF Accountant (fahad2ao@gmail.com)';

function canRefresh(env) {
  return !!(env.BASECAMP_CLIENT_ID && env.BASECAMP_CLIENT_SECRET && env.BASECAMP_REFRESH_TOKEN);
}

/**
 * تجديد توكن الوصول عبر Refresh Token. يُرجع توكناً جديداً.
 */
export async function refreshAccessToken(env) {
  const params = new URLSearchParams({
    type: 'refresh',
    refresh_token: env.BASECAMP_REFRESH_TOKEN,
    client_id: env.BASECAMP_CLIENT_ID,
    client_secret: env.BASECAMP_CLIENT_SECRET,
  });

  const res = await fetch(`${LAUNCHPAD_TOKEN_URL}?${params.toString()}`, {
    method: 'POST',
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Basecamp token refresh failed: ${res.status} ${briefApiError(body)}`);
  }
  const data = await res.json();
  if (!data.access_token) throw new Error('Basecamp token refresh returned no access_token');
  return data.access_token;
}

const API_BASE = 'https://3.basecampapi.com';

/**
 * عميل بيسكامب: يرسل الطلب بالتوكن الحالي، ويجدّده مرة واحدة عند انتهائه
 * (401/403) ثم يحتفظ بالمجدَّد لبقية طلبات العملية نفسها — رفع الملف ثلاثة
 * طلبات متتالية، ولا معنى لتجديد التوكن ثلاث مرات.
 */
function basecampClient(env) {
  let token = env.BASECAMP_TOKEN || null;

  if (!token && !canRefresh(env)) {
    throw new Error(
      'إعدادات بيسكامب ناقصة: أضِف BASECAMP_TOKEN (توكن الوصول)، ويفضّل مع ' +
        'BASECAMP_CLIENT_ID و BASECAMP_CLIENT_SECRET و BASECAMP_REFRESH_TOKEN للتجديد التلقائي.'
    );
  }

  const send = (url, init) =>
    fetch(url, {
      ...init,
      headers: { ...(init.headers || {}), Authorization: `Bearer ${token}`, 'User-Agent': USER_AGENT },
    });

  return async function request(url, init, what) {
    // لا يوجد توكن مباشر → جدّد للحصول على واحد.
    if (!token) token = await refreshAccessToken(env);
    let res = await send(url, init);
    // إن انتهى (401) وأمكن التجديد → جدّد وأعد المحاولة مرة واحدة.
    if ((res.status === 401 || res.status === 403) && canRefresh(env)) {
      token = await refreshAccessToken(env);
      res = await send(url, init);
    }
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Basecamp ${what} failed: ${res.status} ${briefApiError(body)}`);
    }
    return res.json();
  };
}

/**
 * نشر رسالة على لوحة رسائل مشروع في بيسكامب.
 * يستخدم التوكن الحالي مباشرة، ويجدّده تلقائياً مرة واحدة عند انتهائه (401).
 */
export async function postBasecampMessage(env, subject, contentHtml) {
  const request = basecampClient(env);
  const url =
    `${API_BASE}/${env.BASECAMP_ACCOUNT_ID}` +
    `/buckets/${env.BASECAMP_PROJECT_ID}` +
    `/message_boards/${env.BASECAMP_MESSAGE_BOARD_ID}/messages.json`;

  return request(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, content: contentHtml, status: 'active' }),
    },
    'message'
  );
}

/**
 * رفع ملف إلى «المستندات والملفات» (Vault) في مشروع بيسكامب.
 *
 * ثلاث خطوات يفرضها API بيسكامب:
 *   1. رفع البايتات إلى /attachments.json → attachable_sgid.
 *   2. معرّف المجلد: BASECAMP_VAULT_ID إن ضُبط (مجلد فرعي بعينه)، وإلا
 *      المجلد الجذر من أدوات المشروع (dock: vault).
 *   3. إنشاء «Upload» في المجلد يحمل المرفق.
 *
 * @param {object} env
 * @param {object} file
 * @param {string} file.filename     اسم الملف بامتداده (يُرسَل في `name`).
 * @param {string} file.displayName  الاسم المعروض في بيسكامب بلا امتداد.
 * @param {string} file.contentType
 * @param {Uint8Array} file.bytes
 * @param {string} [file.descriptionHtml]
 * @returns {Promise<object>} سجلّ الرفع من بيسكامب (فيه app_url).
 */
export async function uploadBasecampFile(env, { filename, displayName, contentType, bytes, descriptionHtml }) {
  const request = basecampClient(env);
  const account = `${API_BASE}/${env.BASECAMP_ACCOUNT_ID}`;
  const project = env.BASECAMP_PROJECT_ID;

  const { attachable_sgid } = await request(
    `${account}/attachments.json?name=${encodeURIComponent(filename)}`,
    { method: 'POST', headers: { 'Content-Type': contentType }, body: bytes },
    'attachment'
  );
  if (!attachable_sgid) throw new Error('Basecamp attachment returned no attachable_sgid');

  let vaultId = env.BASECAMP_VAULT_ID;
  if (!vaultId) {
    const info = await request(`${account}/projects/${project}.json`, { method: 'GET' }, 'project');
    const vault = (info.dock || []).find((t) => t.name === 'vault');
    if (!vault) {
      throw new Error(
        'أداة «المستندات والملفات» غير مفعّلة في مشروع بيسكامب. فعّلها أو اضبط BASECAMP_VAULT_ID.'
      );
    }
    vaultId = vault.id;
  }

  return request(
    `${account}/buckets/${project}/vaults/${vaultId}/uploads.json`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attachable_sgid,
        base_name: displayName,
        ...(descriptionHtml ? { description: descriptionHtml } : {}),
      }),
    },
    'upload'
  );
}
