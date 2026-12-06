/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/platform-switch.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { House } from "lucide-react";
import { cn } from "../lib/utils.js";
import { PlatformIcon } from "./platform-icon.jsx";
// طبقة التنقّل بين المنصات — تغطّي الشاشة من ضغط منصةٍ في الشريط إلى أن
// تفتح المنصةُ الجديدة صفحتَها.
//
// المنصات كلها أيقوناتٌ على دائرةٍ تملأ الشاشة وتدور ببطء. أيقونة المنصة
// المفتوحة تبدأ كبيرةً في المركز ثم تخفت وتصغر حتى تعود إلى موضعها على
// الدائرة، وما إن تبدأ رحلتها حتى تخرج أيقونة المنصة الجديدة من موضعها
// إلى المركز وتكبر وتتنفّس هناك. أيقوناتٌ وحدها، بلا نصّ ظاهر.
//
// الدائرة تُبنى من البيانات كالشريط: منصةٌ يضيفها مسؤول النظام تظهر
// فيها بأيقونتها — أو بحروفها — بلا إصدار جديد.
//
// وهي عرضٌ لا حراسة ولا تأخير: التحويلة تنطلق في لحظة الضغط والطبقة تغطّي
// انتظارها. والحركة كلها في naf-platform-switch.css لا هنا.
//
// المصطلح من naf-terms.md «طبقة التنقّل بين المنصات»، والقرار في naf-rail.md.
const TERMS = {
    /** المنطوق لقارئ الشاشة — المصطلح نفسه الذي في طبقة الانتقال إلى المنصة. */
    enteringTo: "جارٍ الدخول إلى",
};
export const PlatformSwitch = React.forwardRef(({ platforms, fromId, toId, className, style, ...props }, ref) => {
    const target = platforms.find((p) => p.id === toId);
    const count = Math.max(platforms.length, 1);
    const fromInCircle = Boolean(fromId) && platforms.some((p) => p.id === fromId);
    return (<div ref={ref} 
    /* `alertdialog` كطبقة الانتقال إلى المنصة: لا خيار فيها ولا إغلاق،
       إعلانٌ بأن انتقالاً يجري، ينطقه قارئ الشاشة دون نقل البؤرة. */
    role="alertdialog" aria-live="assertive" aria-busy="true" aria-label={`${TERMS.enteringTo} ${target?.name ?? ""}`.trim()} className={cn("naf-switch", className)} style={{ ...style, ["--naf-switch-n"]: count }} {...props}>
        <div className="naf-switch-orbit" aria-hidden="true">
          {platforms.map((platform, index) => {
            const role = platform.id === toId ? "to" : platform.id === fromId ? "from" : "rest";
            return (<span key={platform.id} className={cn("naf-switch-slot", `naf-switch-slot--${role}`)} style={{ ["--naf-switch-i"]: index }}>
                {/* الدوران المعاكس يُبقي الأيقونة قائمةً والدائرة تدور. */}
                <span className="naf-switch-chip">
                  <PlatformIcon icon={platform.icon} name={platform.name} size={24}/>
                </span>
              </span>);
        })}
        </div>

        {/* المركز نفسه لا منصة له على الدائرة: أيقونته تخفت حيث هي. */}
        {!fromInCircle ? (<span className="naf-switch-home" aria-hidden="true">
            <span className="naf-switch-chip">
              <House size={24} aria-hidden="true"/>
            </span>
          </span>) : null}
      </div>);
});
PlatformSwitch.displayName = "PlatformSwitch";
