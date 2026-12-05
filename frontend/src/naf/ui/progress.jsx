/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/progress.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { cn } from "../lib/utils.js";
const Progress = React.forwardRef(({ className, value, max = 100, ...props }, ref) => {
    const safeMax = max > 0 ? max : 1;
    const clamped = Math.min(Math.max(value, 0), safeMax);
    const percent = (clamped / safeMax) * 100;
    return (<div ref={ref} role="progressbar" aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={clamped} className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)} {...props}>
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }}/>
      </div>);
});
Progress.displayName = "Progress";
export { Progress };
