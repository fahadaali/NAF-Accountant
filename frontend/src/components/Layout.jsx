import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, TrendingUp, ListTree,
  Repeat, Users, ClipboardList, Settings,
} from 'lucide-react';
import {
  AppShell, AppMain, AppHeader, HeaderStart, HeaderEnd, AppContent,
  Rail, RailItem, MenuButton, PanelToggle, Breadcrumbs, AccountMenu, ShellBackdrop, useShell,
} from '../naf/ui/app-shell.jsx';
import { SectionPanel } from '../naf/ui/section-panel.jsx';
import { NafLogo } from '../naf/brand/naf-logo.jsx';
import {
  commitTheme, flushPendingTheme, readCachedAppearance, syncAccountAppearance,
} from '../naf/lib/appearance.js';
import { api } from '../lib/api.js';

/* ═══ هيكل ناف 2.0 — يُركَّب ولا يُعاد بناؤه (CLAUDE.md §٤) ═══

   ثلاث طبقات: شريط المنصات (Rail)، ولوحة الأقسام (SectionPanel)، ومساحة
   العمل. المنصة تمرّر بياناتها، والمكوّنات تملك الترتيب والمقاسات.

   الأسماء من naf-terms.md («محاسب ناف — نصوص الواجهة» و«مجموعات التنقّل»)،
   والأيقونات من naf-icons.md («المحاسبة والمالية» و«التنقّل»).

   الأقسام بلا عنوان ثلاثةٌ للعضو وأربعةٌ للمسؤول — «أربعة أو أقل تُسرد بلا
   عنوان». و«شجرة الحسابات» تحت «النظام» بقرار المالك: تُضبط بالمزامنة من
   وافق ثم تُراجَع. و«الإعدادات» في الموضعين المسجّلين: آخر الشريط، وآخر
   «النظام» — ويراها كل عضو بقرار المالك. */

const PLATFORM_TITLE = 'محاسب ناف';
const PLATFORM_SUBTITLE = 'المحاسبة الآلية المتكاملة';

const HOME = { key: 'home', label: 'لوحة التحكم', icon: LayoutDashboard, href: '/' };

const SECTIONS = [
  { key: 'transactions', label: 'العمليات', icon: ArrowLeftRight, href: '/transactions' },
  { key: 'analytics', label: 'التحليلات', icon: TrendingUp, href: '/analytics' },
  { key: 'recurring', label: 'العمليات المتكرّرة', icon: Repeat, href: '/recurring', adminOnly: true },
];

const SYSTEM = [
  { key: 'accounts', label: 'شجرة الحسابات', icon: ListTree, href: '/accounts' },
  { key: 'logs', label: 'سجلّ النظام', icon: ClipboardList, href: '/logs' },
  { key: 'members', label: 'المستخدمون والصلاحيات', icon: Users, href: '/members', adminOnly: true },
  { key: 'settings', label: 'الإعدادات', icon: Settings, href: '/settings' },
];

/** درجة الصلاحية كما هي مسجّلة — تُعرض في صدر قائمة الحساب. */
const ROLE_LABELS = { admin: 'مسؤول', editor: 'محرّر', viewer: 'مستخدم (اطّلاع)' };

function isActive(href, pathname) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** يغلق ورقة اللوحة على الجوال عند الانتقال — وإلا بقيت فوق الشاشة الجديدة. */
function CloseDrawerOnNavigate() {
  const { setOpen } = useShell();
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return null;
}

/** يكتب الوضع إلى الحساب عبر خادم المنصة؛ true فقط إن أقرّ المركز (الخادم يردّ 502 عند فشله فيرمي `request`). */
const writeTheme = (theme) => api.setTheme(theme).then((r) => r?.ok === true, () => false);

/**
 * المظهر من الحساب في المركز (naf-appearance.md): يُقرأ عند التركيب وعند
 * العودة إلى الصفحة، ويُكتب الوضع إلى الحساب حين يغيّره القارئ.
 *
 * - كل قراءة تمرّ على `syncAccountAppearance`: ردٌّ ناقص يُهمل (كان يتحوّل إلى
 *   «يتبع النظام» فيمحو الاختيار)، واختيارٌ لم يقرّه الحساب بعد يبقى مطبّقاً
 *   ويُعاد إرساله.
 * - `commitTheme` يطبّق الاختيار فوراً ويعلّقه ثم يكتبه. ولا تحفظ المنصة نسختها:
 *   ما في المتصفّح ذاكرةُ منع الوميض، والمعلّق طابورُ كتابة يُمحى بإقرار الحساب.
 */
function useAccountAppearance() {
  const [prefs, setPrefs] = useState(() => readCachedAppearance());
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const load = useCallback(async () => {
    try {
      const res = await api.appearance();
      const next = syncAccountAppearance(res.appearance, writeTheme);
      if (next) setPrefs(next);
      else flushPendingTheme(writeTheme);
    } catch (_) {
      /* المركز متعذّر — يبقى ما طبّقه سكربت الإقلاع، ويُعاد إرسال المعلّق. */
      flushPendingTheme(writeTheme);
    }
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const setTheme = (theme) => {
    setPrefs(commitTheme(prefsRef.current, theme, writeTheme));
  };

  return [prefs, setTheme];
}

/** المنصات في الشريط من المركز. إن تعذّر الطلب يُرسم الشريط بأوّله وآخره. */
function useRail() {
  const [rail, setRail] = useState({ platforms: [], currentId: null });
  useEffect(() => {
    api.rail()
      .then((res) => setRail({ platforms: res.platforms || [], currentId: res.currentId }))
      .catch(() => {});
  }, []);
  return rail;
}

function ShellBody({ children, user, center, onLogout, isAdmin }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [prefs, setTheme] = useAccountAppearance();
  const rail = useRail();

  const visible = (item) => !item.adminOnly || isAdmin;
  const withActive = (item) => ({ ...item, active: isActive(item.href, pathname) });

  const home = withActive(HOME);
  const sections = SECTIONS.filter(visible).map(withActive);
  const system = SYSTEM.filter(visible).map(withActive);
  const current = [home, ...sections, ...system].find((i) => i.active);

  const settingsHref = '/settings';

  return (
    <>
      <CloseDrawerOnNavigate />

      <Rail
        homeHref={center ? `${center.replace(/\/+$/, '')}/` : null}
        platforms={rail.platforms}
        currentId={rail.currentId ?? undefined}
        mark={<NafLogo variant="mark" onSurface="deep" className="h-8" />}
      >
        <RailItem
          href={settingsHref}
          label="الإعدادات"
          icon={<Settings size={24} aria-hidden="true" />}
          onClick={(e) => {
            e.preventDefault();
            navigate(settingsHref);
          }}
        />
      </Rail>

      <SectionPanel
        title={PLATFORM_TITLE}
        subtitle={PLATFORM_SUBTITLE}
        home={home}
        sections={sections}
        groups={{ system }}
        renderLink={(item, props) => (
          <NavLink to={item.href} end={item.href === '/'} className={props.className} aria-current={props['aria-current']}>
            {props.children}
          </NavLink>
        )}
      />

      <AppMain>
        <AppHeader>
          <HeaderStart>
            <MenuButton />
            <PanelToggle />
            <Breadcrumbs
              items={[
                { label: PLATFORM_TITLE, href: '/' },
                ...(current ? [{ label: current.label }] : []),
              ]}
            />
          </HeaderStart>
          <HeaderEnd>
            {/* الاسم كما هو ولو كان فارغاً — البديل في المكوّن المسجَّل. */}
            <AccountMenu
              name={user?.name}
              email={user?.email}
              role={ROLE_LABELS[user?.role]}
              avatarUrl={user?.picture ?? undefined}
              theme={prefs.theme}
              onThemeChange={setTheme}
              onLogout={onLogout}
            />
          </HeaderEnd>
        </AppHeader>

        <AppContent>{children}</AppContent>
      </AppMain>

      {/* الحجاب يُكتب بعد المحتوى دائماً لا شرطاً — naf-section-panel.md «الحالة والحركة». */}
      <ShellBackdrop />
    </>
  );
}

export default function Layout({ children, user, center, onLogout, isAdmin }) {
  return (
    <AppShell>
      <ShellBody user={user} center={center} onLogout={onLogout} isAdmin={isAdmin}>
        {children}
      </ShellBody>
    </AppShell>
  );
}
