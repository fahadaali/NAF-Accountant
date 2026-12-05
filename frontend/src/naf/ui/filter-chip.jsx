/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/filter-chip.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { cn } from "../lib/utils.js";
const FilterChip = React.forwardRef(({ className, pressed, count, children, type = "button", ...props }, ref) => (<button ref={ref} type={type} aria-pressed={pressed} className={cn("inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-sm border px-3", "text-sm font-medium transition-colors", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", "focus-visible:ring-offset-2 focus-visible:ring-offset-background", "disabled:pointer-events-none disabled:opacity-50", "[&_svg]:size-4 [&_svg]:shrink-0", pressed
        ? "border-primary bg-primary-soft text-primary-strong"
        : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground", className)} {...props}>
      {children}
      {count !== undefined && (<span className="font-semibold tabular-nums">
          <bdi>{count}</bdi>
        </span>)}
    </button>));
FilterChip.displayName = "FilterChip";
export { FilterChip };
