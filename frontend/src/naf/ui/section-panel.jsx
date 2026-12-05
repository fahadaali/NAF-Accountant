/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/section-panel.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { Search } from "lucide-react";
import { Button } from "./button.jsx";
import { Input } from "./input.jsx";
import { NavCount, Sidebar, SidebarFooter, SidebarGroupLabel, SidebarHeader, SidebarNav, navLinkClassName, useShell, } from "./app-shell.jsx";
/** أسماء المجموعات الأربع وترتيبها — naf-terms.md «مجموعات التنقّل». */
const GROUPS = [
    { key: "content", label: "المحتوى" },
    { key: "measurement", label: "القياس" },
    { key: "communication", label: "التواصل" },
    { key: "system", label: "النظام" },
];
/** أقسامٌ بلا عنوان: أربعةٌ أو أقل، وإلا فالمجموعات. */
const MAX_UNGROUPED = 4;
function ItemContent({ item }) {
    const Icon = item.icon;
    return (<>
      <Icon size={20} aria-hidden="true"/>
      <span className="naf-nav-label">{item.label}</span>
      {item.count != null ? <NavCount>{item.count}</NavCount> : null}
    </>);
}
function PanelNavItem({ item, renderLink, }) {
    const { setOpen } = useShell();
    const className = navLinkClassName(item.active);
    const current = item.active ? "page" : undefined;
    const children = <ItemContent item={item}/>;
    if (item.href != null) {
        if (renderLink) {
            return <>{renderLink(item, { className, "aria-current": current, children })}</>;
        }
        return (<a href={item.href} className={className} aria-current={current}>
        {children}
      </a>);
    }
    // وجهةٌ بحالة: زرٌّ في شكل الرابط. يغلق الورقة على الجوال كما يغلقها
    // الرابط في Sidebar — لا تبقى الورقة فوق القسم الذي اختاره القارئ.
    return (<button type="button" className={className} aria-current={current} onClick={() => {
            item.onSelect?.();
            setOpen(false);
        }}>
      {children}
    </button>);
}
export const SectionPanel = React.forwardRef(({ title, subtitle, primaryAction, search, home, sections = [], groups = {}, records, footer, renderLink, className, }, ref) => {
    // بلا process.env: المكوّن يُستهلك في Vite وNext معاً، وVite لا يعرّف process
    // في الواجهة. والتنبيه لا يظهر إلا لمنصةٍ خالفت القاعدة، فلا ضجيج منه.
    if (sections.length > MAX_UNGROUPED) {
        console.warn(`SectionPanel: ${sections.length} أقسام بلا عنوان. فوق ${MAX_UNGROUPED} تُوزَّع على المجموعات الأربع — naf-terms.md «مجموعات التنقّل».`);
    }
    const ActionIcon = primaryAction?.icon;
    const query = search?.value.trim() ?? "";
    return (<Sidebar ref={ref} className={className}>
        <SidebarHeader>
          <div>
            <div className="naf-sidebar-brand-name">{title}</div>
            {subtitle ? <div className="naf-sidebar-brand-sub">{subtitle}</div> : null}
          </div>
        </SidebarHeader>

        {primaryAction || search ? (<div className="naf-panel-actions">
            {primaryAction ? (<Button className="w-full" onClick={primaryAction.onClick}>
                {ActionIcon ? <ActionIcon aria-hidden="true"/> : null}
                {primaryAction.label}
              </Button>) : null}
            {search ? (<>
                <div className="naf-panel-search">
                  <Search size={16} aria-hidden="true"/>
                  <Input type="search" className="ps-10" aria-label={search.placeholder} placeholder={search.placeholder} value={search.value} onChange={(e) => search.onValueChange(e.target.value)} onKeyDown={(e) => {
                    if (e.key === "Enter" && query && search.onSubmit)
                        search.onSubmit(query);
                }}/>
                </div>
                {query && search.onSubmit && search.submitLabel ? (<Button variant="ghost" size="sm" className="justify-start" onClick={() => search.onSubmit?.(query)}>
                    <Search aria-hidden="true"/>
                    {search.submitLabel}
                  </Button>) : null}
              </>) : null}
          </div>) : null}

        <div className="naf-panel-body">
          <SidebarNav>
            {home ? <PanelNavItem item={home} renderLink={renderLink}/> : null}
            {sections.map((item) => (<PanelNavItem key={item.key} item={item} renderLink={renderLink}/>))}
            {GROUPS.map(({ key, label }) => {
            const items = groups[key];
            // المجموعة الفارغة لا تظهر: العنوان يسقط مع آخر عنصرٍ تحته.
            if (!items || items.length === 0)
                return null;
            return (<React.Fragment key={key}>
                  <SidebarGroupLabel>{label}</SidebarGroupLabel>
                  {items.map((item) => (<PanelNavItem key={item.key} item={item} renderLink={renderLink}/>))}
                </React.Fragment>);
        })}
          </SidebarNav>

          {records ? (<section className="naf-panel-records" aria-label={records.label}>
              <SidebarGroupLabel>{records.label}</SidebarGroupLabel>
              {records.children}
            </section>) : null}
        </div>

        {footer ? <SidebarFooter>{footer}</SidebarFooter> : null}
      </Sidebar>);
});
SectionPanel.displayName = "SectionPanel";
