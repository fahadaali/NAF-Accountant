/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/theme-toggle.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyThemeChoice, isThemeChoice, readThemeChoice, } from "../lib/appearance.js";
import { SegmentedControl } from "./segmented-control.jsx";
// الدوال في lib/appearance.ts بلا "use client" — يُعاد تصديرها هنا للاستيراد
// القديم في المتصفّح؛ والخادم يستورد من @/lib/appearance وحده.
export { applyThemeChoice, isThemeChoice, readThemeChoice };
// مُبدِّل المظهر: ثلاث حالات لا حالتان — يتبع النظام، فاتح، داكن.
//
// حالتان فقط فخّ: قارئٌ نظامه فاتح واختار «فاتح» لا يجد طريقاً للعودة إلى
// «يتبع النظام» عند تغيّره. ولذلك «يتبع النظام» هي الافتراض وتبقى خياراً ظاهراً.
//
// الاختيار يُحفظ، ويُطبَّق بوضع صنف .dark على عنصر الجذر — وهو ما يتوقّعه
// naf-theme.css عبر @custom-variant dark.
//
// موضعه ثابت: «المظهر» في قائمة الحساب، في كل منصة وفي المركز. والاختيار
// واحدٌ في حساب القارئ — يغيّره في منصةٍ فيجده في الأخرى وفي المركز. فالمنصة
// تمرّر `value` من ملف المستخدم وتحفظ ما يصلها في `onValueChange` إلى الحساب.
// وبلا `value` يعمل وحده بالمتصفّح — للمعاينة لا للمنصات.
//
// المصطلحات من naf-terms.md والأيقونات من naf-icons.md. الأيقونات لا تُقلب.
const OPTIONS = [
    { value: "system", label: "يتبع النظام", icon: Monitor, iconOnly: true },
    { value: "light", label: "الوضع الفاتح", icon: Sun, iconOnly: true },
    { value: "dark", label: "الوضع الداكن", icon: Moon, iconOnly: true },
];
/**
 * مجموعة اختيار مقطّع للمظهر. تُعرض كمجموعة واحدة لأن الحالات الثلاث متكافئة،
 * ولأن إخفاء «يتبع النظام» داخل قائمة يجعلها خياراً منسيّاً.
 */
export const ThemeToggle = React.forwardRef(({ iconSize = 20, value, onValueChange, className, ...props }, ref) => {
    const controlled = value !== undefined;
    const [inner, setInner] = React.useState("system");
    const choice = controlled ? value : inner;
    // بلا حساب: القراءة من المتصفّح بعد التركيب — localStorage غير متاح
    // أثناء التصيير على الخادم.
    React.useEffect(() => {
        if (controlled)
            return;
        const stored = readThemeChoice();
        setInner(stored);
        applyThemeChoice(stored);
    }, [controlled]);
    const select = (next) => {
        if (!controlled)
            setInner(next);
        applyThemeChoice(next);
        onValueChange?.(next);
    };
    // الشكل والسلوك من SegmentedControl: محطّةٌ واحدة في التاب، والأسهم
    // تنقل بين الحالات الثلاث وتختار معها.
    return (<SegmentedControl ref={ref} aria-label="المظهر" options={OPTIONS} value={choice} onValueChange={select} iconSize={iconSize} className={className} {...props}/>);
});
ThemeToggle.displayName = "ThemeToggle";
