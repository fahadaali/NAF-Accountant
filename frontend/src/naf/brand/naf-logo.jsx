/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/brand/naf-logo.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { cn } from "../lib/utils.js";
/**
 * شعار ناف.
 *
 * اختيار النسخة يتبع الوضع تلقائياً: النسخة الملوّنة في الوضع الفاتح،
 * والنسخة البيضاء في الوضع الداكن. التبديل بـ CSS لا بجافاسكربت،
 * فلا يظهر الشعار الخطأ في أول إطار.
 *
 * الشعار لا يُقلب في RTL أبداً.
 *
 * **والوضع ليس هو السطح.** النسخة الفاتحة ترسم حرف العلامة بالكحلي
 * `--mark-navy`، فإن جلست على `--surface-deep` — وهو كحليٌّ داكن في
 * الوضعين معاً لا في الداكن وحده — اختفت العلامة في الوضع الفاتح.
 * وهذا وقع فعلاً في شاشة دخول `naf-manger`: ترويسة `bg-surface-deep`
 * والشعار فيها بالنسخة الفاتحة، فلا يُرى نصفَ الوقت.
 *
 * لذلك `onSurface="deep"`: تُثبّت النسخة البيضاء مهما كان الوضع. تُستعمل
 * على `--surface-deep` و`--sidebar` الداكن وأغلفة الشرائح — كل سطحٍ لا
 * يتبع لونُه مظهرَ القارئ. ولا تُستعمل على `--card` ولا `--background`:
 * هناك السطح يتبع الوضع، والتبديل التلقائي هو الصواب.
 */
const SOURCES = {
    full: { light: "/brand/naf-logo.svg", dark: "/brand/naf-logo-dark.svg" },
    mark: { light: "/brand/naf-mark.svg", dark: "/brand/naf-mark-dark.svg" },
};
const MONO_SOURCE = "/brand/naf-logo-mono.svg";
const NafLogo = React.forwardRef(({ variant = "full", onSurface = "auto", className, imageClassName, alt = "شعار ناف", ...props }, ref) => {
    const image = cn("block h-full w-auto select-none", imageClassName);
    if (variant === "mono") {
        return (<span ref={ref} className={cn("inline-flex h-12", className)} {...props}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MONO_SOURCE} alt={alt} className={image}/>
        </span>);
    }
    const source = SOURCES[variant];
    /* صورة واحدة لا صورتان: السطح الداكن لا يبدّل، فلا معنى لتحميل
       النسخة الفاتحة وإخفائها. */
    if (onSurface === "deep") {
        return (<span ref={ref} className={cn("inline-flex h-12", className)} {...props}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={source.dark} alt={alt} className={image}/>
        </span>);
    }
    return (<span ref={ref} className={cn("inline-flex h-12", className)} {...props}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={source.light} alt={alt} className={cn(image, "dark:hidden")}/>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={source.dark} alt={alt} className={cn(image, "hidden dark:block")}/>
      </span>);
});
NafLogo.displayName = "NafLogo";
export { NafLogo };
