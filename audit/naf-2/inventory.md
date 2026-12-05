# الجرد العام — المحاسب الذكي (`NAF-Accountant`)

## الإطار والتشغيل

| الطبقة | الإصدار | ملاحظة |
|---|---|---|
| الخادم | Hono `^4.6.14` على Cloudflare Workers (`wrangler ^4.20.0`)، وD1 وR2 وKV | يخدم `frontend/dist` **المرفوع في المستودع** (`.gitignore` يستثنيه عمداً). فكل تغيير في الواجهة لا يصل إلى الإنتاج إلا بعد إعادة بناء `dist` ورفعه |
| الدخول | `naf-auth` من `github:fahadaali/naf-auth#v3.4.0` | الدخول الموحّد عبر المركز `naf-id` |
| الواجهة | React `^18.3.1`، وVite `^6.0.5`، وreact-router-dom `^6.28.0` | JSX، بلا TypeScript |
| التنسيق | Tailwind v4 (`^4.3.3`) عبر `@tailwindcss/vite` | `tailwind.config.js` و`postcss.config.js` فارغان عمداً منذ ترحيل v1. **لا ثيم موازٍ** |
| الأيقونات | `lucide-react` **`1.27.0`** مثبّت بدقّة | يطابق `registry.json` في v2.15.2 (`lucide-react@1.27.0`). لا ترقية مطلوبة |
| رمز الريال | `@emran-alhaddad/saudi-riyal-font` **`1.1.0`** مثبّت بدقّة | يطابق v2.15.2. و`naf-currency.css` مطابق حرفياً |
| الخط | `@fontsource/ibm-plex-sans-arabic` `^5.3.0` | نطاق مفتوح `^`. غير ملزم بالتثبيت الدقيق في §٣ و§٨، فهما يخصّان Lucide وخط الريال |

## نسخة السجلّ المنسوخة في المنصة — v1.55.0

| الملف في المنصة | مقابله في v2.15.2 | الفرق |
|---|---|---|
| `frontend/src/naf-theme.css` | `naf-theme.css` | 494 سطراً مقابل 875، و579 سطر فرق. فيه لوحة جديدة، و**خمسة أنصاف أقطار** (`--radius-control/row/card/panel/frame`)، و**الزجاج** (`--glass*`)، و**التمييز** `--emphasis*`، و**الشريط** `--rail*`، و`--selection*`/`--highlight*`، و`--focus-ring-*`، و`--leading-prose`، و`--surface-inset`، و`--space-1…12`. **صفر منها في نسخة المنصة** |
| `frontend/src/naf/naf-app-shell.css` | `registry/naf/ui/naf-app-shell.css` | 649 سطراً مقابل 1197، و716 سطر فرق |
| `frontend/src/naf/ui/app-shell.jsx` | `registry/naf/ui/app-shell.tsx` | v2 أضاف `Rail` و`RailItem` و`PanelToggle` و`Breadcrumbs` و`SidebarGroupLabel` و`NavCount` و`Page`، و`AccountMenu` بـ`theme`/`onThemeChange`، وجعل `appearance` مهجوراً |
| `frontend/src/naf/lib/format.js` | `registry/naf/lib/format.ts` | v2 أضاف `formatDayHeading` و`formatPercent` و`formatUsd` |
| `naf-font.css`، `naf-safe-area.css`، `naf/currency/naf-currency.css` | — | **مطابقة** |
| `naf/ui/{alert,badge,button,card,dialog,input,select,table,theme-toggle}.jsx` | `.tsx` في السجلّ | المنصة JSX والسجلّ TSX، فالنسخ يحتاج تحويلاً كما حدث في v1 |
| `naf-terms.md`، `naf-icons.md` (الجذر) | — | **مختلفان**: نسختا v1.55.0. وCLAUDE.md في الجذر مختلف أيضاً (ينقصه: الهيكل يُركَّب، وحلقة التركيز، والأنصاف الخمسة، و`leading-prose`، و`--emphasis`، والزجاج، والشريط، والتحديد والإبراز، والمظهر في الحساب، والبند ١٢ في تعريف الإنجاز) |
| `docs/naf-pwa.md` | `registry/naf/pwa/naf-pwa.md` | v2 غيّر theme-color إلى `#e4e6e9` / `#0e1114` |
| `.github/workflows/release.yml` | `naf-governance` | المنصة تستعمل `npm install` و`cache-dependency-path: frontend/package-lock.json`. والسجلّ أضاف إعادة توجيه git+ssh إلى HTTPS (لـ`naf-auth`) وفحص `registry.json`. **قرار في دفعة الحوكمة**: الملف في المنصة معدَّل محلياً عن نسخة السجلّ |
| `scripts/build-app-icons.mjs`، `.github/scripts/release.mjs`، `.gitmessage` | — | **مطابقة** |
| `.claude/skills/` | `naf-skills` | **غير موجودة في المنصة** |

## مكوّنات الواجهة — مجمّعة بالوظيفة

| الوظيفة | الموجود في المنصة | من السجلّ؟ | ما يقابله في v2.15.2 |
|---|---|---|---|
| الهيكل | `components/Layout.jsx` يركّب `AppShell` و`Sidebar` و`SidebarHeader` و`SidebarNav` و`SidebarFooter` و`AppHeader` و`MenuButton` و`PlatformsLink` و`AccountMenu` | قطعٌ من السجلّ مركّبةٌ محلياً | **`SectionPanel` و`Rail` و`AppHeader` و`AccountMenu`** (انظر `shell-mapping.md`). v2 يمنع تركيب اللوحة من القطع |
| عنوان الصفحة | `<h2 className="text-2xl font-bold">` + `<p>` في 11 صفحة | يدوي | `naf-page-header` / `Page` |
| بطاقة إحصاء | 4 بطاقات في `Dashboard.jsx` (مربّع أيقونة `rounded-xl` + رقم `text-3xl`) | يدوي | `naf-stat-card` |
| شريط نسبة | `Analytics.jsx:47-49` (`div` بـ`rounded-full` و`style={{width}}`) | يدوي | `progress` |
| رسم بياني | `Analytics.jsx`: SVG خطّي يدوي (`<svg>`) بألوان `chart-*` | يدوي | لا مكوّن رسم في السجلّ. يبقى، ويُراجَع للاتجاه |
| مربّع اختيار | `<input type="checkbox">` ×3 (`Transactions` ×2، `Team` ×1) | خام | `checkbox` |
| قائمة منسدلة | `<select>` خام في `Members.jsx:157` بحلقة تركيز يدوية | خام | `select` (موجود في المنصة أصلاً ويُستعمل في 4 صفحات) |
| حوار تأكيد | `components/ConfirmDialog.jsx` فوق `Dialog` | محلي فوق السجلّ | لا مكوّن تأكيد في السجلّ. يبقى، **ثقة متوسطة** |
| عارض المرفق | `components/MediaViewer.jsx` (iframe لـPDF، وصورة، وصوت) | محلي | لا مقابل |
| شارة الحالة | `components/StatusBadge.jsx` فوق `Badge` | محلي فوق السجلّ، والقيم من naf-terms | يبقى، ويُحدَّث إن تغيّرت الحالات |
| أيقونة المصدر | `components/SourceIcon.jsx` | محلي، والأيقونات من الخريطة | يبقى |
| المبلغ | `components/Amount.jsx` → `components/Money.jsx` → `naf/currency/money.jsx` | السجلّ للريال. ونصّ للعملات الأخرى | يبقى. و`formatUsd` في v2 للدولار (انظر `formatting.md`) |
| البحث | حقل `Input` مع `Search` و`ps-10` في `Transactions.jsx` | السجلّ + تركيب | يبقى في الصفحة. ليس بحث اللوحة |
| مُبدِّل المظهر | `naf/ui/theme-toggle.jsx` عبر `appearance=` (مهجور في v2) + سكربت في `index.html` يقرأ `localStorage` | السجلّ v1 | v2: المظهر في **الحساب** عبر `naf-id` (`theme`/`onThemeChange`/`applyAppearance`)، **لا تخزين محلي** |
| الجدول والزرّ والحقل والتنبيه والشارة والبطاقة والحوار | `naf/ui/*` | السجلّ v1 | تُحدَّث إلى v2.15.2 |

**غير مستعمل في السجلّ ويُتوقّع أن يُحتاج:** `tabs` (التحليلات: 3 أو 6 أشهر في `Select`)، و`spinner` (`LoaderCircle` اليدوي في صفحتين)، و`dropdown-menu`، و`filter-chip` («الأخطاء فقط» في السجلّ زرّ تبديل).

**صفحة ميتة:** `pages/Login.jsx` مستوردة في `App.jsx:15` ولا يعرضها أي مسار منذ الدخول الموحّد. لا تُحذف (القاعدة)، وتُستثنى من الترحيل، **ويُطلب قرار بشأنها**.

**شاشتا إدارة متداخلتان:** `/team` «الفريق والصلاحيات» (مستخدمو لوحة بكلمة مرور + محادثات تليجرام المصرّح لها) و`/members` «المستخدمون والصلاحيات» (أعضاء الدخول الموحّد). الأولى تبدو من نظام الدخول السابق. **قرار سلوكي لا تصميمي، يُرفع للمستخدم.**

## الوضع الداكن

- `.dark` على `<html>`، ويضبطه سكربت في `index.html` قبل الرسم من `localStorage['naf-theme']`، و`theme-toggle.jsx` الثلاثي (نظام/فاتح/داكن).
- **v2 ينقل الاختيار إلى الحساب في `naf-id`**: «لا تحفظ المنصة نسختها». وهذا يتطلّب عقداً من الخادم إلى المركز (`docs/naf-appearance.md` في السجلّ) وتغييراً في `src/` وفي `naf-auth` على الأرجح. **سلوك لا شكل، فيُسأل قبل التنفيذ.**
- لقطات الوضعين للمنصة اليوم في `screenshots/`.

## الزجاج والخلفية

لا شيء في المنصة اليوم. وفي v2 تُرسم الخلفية `--background-glow` من `naf-theme.css` على `body::before`، ويُطبَّق الزجاج على اللوحة ومساحة العمل والحوارات، ويقرأ إعداده (`data-glass`، `data-backdrop`، `data-backdrop-motion`) من الحساب عبر `naf-appearance`. **المنصة لا تعرض `AppearanceSettings` أبداً.**

## ملفات الشعار والأيقونات

| الملف | الحال |
|---|---|
| `frontend/public/brand/naf-mark.svg` | مطابق بايتاً لبايت لـ`naf-mark.svg` في السجلّ |
| `frontend/public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png` | مولَّدة بـ`npm run icons` من خلفية `--background` في v1. **تُعاد توليدها** بعد تحديث الثيم (v2: `#e4e6e9`) |
| `frontend/public/manifest.webmanifest` | `background_color` و`theme_color` = `#e8ebed` (v1). وفي v2.15.2: `#e4e6e9`. الاسمان «ناف — المحاسب» و«المحاسب» مطابقان لـ§١٢ |
| شعار في الواجهة | لا يُعرض شعار اليوم، فرأس اللوحة نصّ. وفي v2 العلامة في **رأس الشريط** (`<NafLogo variant="mark" onSurface="deep" />` من `naf-logo`) |

## مخالفات الاتجاه والإيموجي (الواجهة)

| البند | العدد |
|---|---|
| `ml-` `mr-` `pl-` `pr-` `left-` `right-` `text-left` `text-right` `border-l/r` `rounded-l/r` `float-left/right` | **0** |
| `margin/padding-left/right` و`left:`/`right:` في CSS | 0. والموضعان الوحيدان مفتاحا كائن إحداثيات رسم في `Analytics.jsx:74` |
| إيموجي في الواجهة | **0** |
| إيموجي في الخادم | 176 (32 رمزاً). كلها في رسائل تليجرام وبيسكامب (استثناء §٣) أو في تعليقات الشيفرة ونصّ تعليمات Claude. التفصيل في `exceptions.md` |
| أيقونات من غير Lucide | 0 |
| SVG مضمَّن يكرّر أيقونة Lucide | 1: `src/routes/basecamp_oauth.js:117` (مثلث تنبيه مرسوم بمسارات Lucide). صفحة HTML من الخادم لا React. **ثقة متوسطة**: يبدو `TriangleAlert` منسوخاً، فيُتحقَّق من معناه في الخريطة |
