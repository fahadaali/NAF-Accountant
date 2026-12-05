/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/page-header.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { cn } from "../lib/utils.js";
export const PageHeader = React.forwardRef(({ title, description, actions, children, className, ...props }, ref) => (<header ref={ref} className={cn("flex flex-col gap-4", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl font-semibold text-foreground">{title}</h1>
          {description ? (<p className="max-w-prose text-base text-muted-foreground">{description}</p>) : null}
        </div>
        {/* min-w-0 لا shrink-0: الأزرار الكثيرة تلتفّ داخل عرض الشاشة بدل أن
        تفيض أفقياً عند 375. */}
        {actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>));
PageHeader.displayName = "PageHeader";
