/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/field.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { Check, CircleAlert } from "lucide-react";
import { cn } from "../lib/utils.js";
// الحقل: تسميةٌ فوق عنصر تحكّم، وتحته شرحٌ أو رسالة.
//
// لا هامش خارجي: المسافة بين حقلٍ وحقل يضعها الحاضن (flex-col gap-4)،
// كما في كل مكوّنات السجلّ (§٤).
//
// الرسالة أيقونةٌ ونصّ معاً، والأيقونة من naf-icons.md «رسائل الحقول
// والنماذج»: الخطأ CircleAlert والنجاح Check، ولونهما ‎*-strong‎ لأن
// السطر نصٌّ صغير. اللون وحده لا يحمل المعنى (§٦).
// min-w-0: الحقل كثيراً ما يكون عنصراً في صفٍّ مرن (مرشّحات فوق جدول)، وعرضُ عنصر
// flex الأدنى محتواه — فحقلٌ عريض المحتوى يدفع الصفّ خارج الشاشة عند 375 بدل أن ينكمش.
const Field = React.forwardRef(({ className, ...props }, ref) => (<div ref={ref} className={cn("flex min-w-0 flex-col gap-2", className)} {...props}/>));
Field.displayName = "Field";
const Label = React.forwardRef(({ className, ...props }, ref) => (<label ref={ref} className={cn("text-sm font-semibold text-foreground", "peer-disabled:cursor-not-allowed peer-disabled:opacity-50", className)} {...props}/>));
Label.displayName = "Label";
const FieldHint = React.forwardRef(({ className, ...props }, ref) => (<p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props}/>));
FieldHint.displayName = "FieldHint";
// role=alert للخطأ وحده: يُعلَن فور ظهوره. والنجاح status لا يقاطع القارئ.
const FieldMessage = React.forwardRef(({ className, tone, children, ...props }, ref) => {
    const Icon = tone === "error" ? CircleAlert : Check;
    return (<p ref={ref} role={tone === "error" ? "alert" : "status"} className={cn("inline-flex items-center gap-1.5 text-sm", tone === "error" ? "text-destructive-strong" : "text-success-strong", "[&_svg]:size-4 [&_svg]:shrink-0", className)} {...props}>
        <Icon aria-hidden="true"/>
        <span>{children}</span>
      </p>);
});
FieldMessage.displayName = "FieldMessage";
export { Field, Label, FieldHint, FieldMessage };
