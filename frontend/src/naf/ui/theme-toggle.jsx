/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/theme-toggle.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { SegmentedControl } from "./segmented-control.jsx";
const STORAGE_KEY = "naf-theme";
export function isThemeChoice(v) {
    return v === "system" || v === "light" || v === "dark";
}
const OPTIONS = [
    { value: "system", label: "يتبع النظام", icon: Monitor, iconOnly: true },
    { value: "light", label: "الوضع الفاتح", icon: Sun, iconOnly: true },
    { value: "dark", label: "الوضع الداكن", icon: Moon, iconOnly: true },
];
/** يقرأ الاختيار المحفوظ — «يتبع النظام» إن لم يوجد أو تعذّر التخزين. */
export function readThemeChoice() {
    try {
        const v = window.localStorage.getItem(STORAGE_KEY);
        return v === "light" || v === "dark" ? v : "system";
    }
    catch {
        return "system";
    }
}
// متابعة النظام على مستوى الصفحة لا المكوّن: المُبدِّل داخل قائمةٍ لا تُركَّب
// إلا مفتوحة، فمتابعةٌ في المكوّن تموت بإغلاقها.
let stopWatchingSystem = null;
/** يطبّق الاختيار على عنصر الجذر ويحفظه نسخةً في المتصفّح. */
export function applyThemeChoice(choice) {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const dark = choice === "dark" || (choice === "system" && mq.matches);
    root.classList.toggle("dark", dark);
    stopWatchingSystem?.();
    stopWatchingSystem = null;
    if (choice === "system") {
        const onChange = () => root.classList.toggle("dark", mq.matches);
        mq.addEventListener("change", onChange);
        stopWatchingSystem = () => mq.removeEventListener("change", onChange);
    }
    try {
        if (choice === "system")
            window.localStorage.removeItem(STORAGE_KEY);
        else
            window.localStorage.setItem(STORAGE_KEY, choice);
    }
    catch {
        /* التخزين غير متاح — يبقى الاختيار لهذه الجلسة */
    }
}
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
