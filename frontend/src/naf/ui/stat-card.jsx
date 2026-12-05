/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/stat-card.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { Equal, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "../lib/utils.js";
// naf-terms.md §١٣ «الاتجاه عن الفترة السابقة».
const DIRECTION_TERMS = { up: "ارتفاع", down: "انخفاض", flat: "ثبات" };
export const StatCard = React.forwardRef(({ label, value, change, direction = "up", target = "higher_better", hint, featured = false, emphasis = false, className, ...props }, ref) => {
    const Icon = direction === "down" ? TrendingDown : direction === "flat" ? Equal : TrendingUp;
    const worse = (direction === "down" && target === "higher_better") ||
        (direction === "up" && target === "lower_better");
    const better = direction !== "flat" && target !== "range" && !worse;
    return (<div ref={ref} className={cn("flex flex-col gap-2 rounded-lg border border-border p-5 text-start", featured ? "bg-card text-card-foreground shadow-sm" : "bg-surface-inset text-foreground", className)} {...props}>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-end gap-3">
          <bdi className="text-4xl font-semibold tabular-nums text-foreground">{value}</bdi>
          {change ? (<span className={cn("mb-1 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold", worse
                ? "bg-destructive-soft text-destructive-strong"
                : better && emphasis
                    ? "bg-emphasis-soft text-emphasis-strong"
                    : "bg-muted text-muted-foreground")}>
              <Icon aria-hidden="true" className="size-4"/>
              {/* الأيقونة زخرفيّة لقارئ الشاشة والمقدار بلا إشارة — فالاتجاه
                يُقرأ نصّاً من naf-terms.md §١٣، وإلا سمع «3%» بلا صعود ولا هبوط. */}
              <span className="sr-only">{DIRECTION_TERMS[direction]}</span>
              <bdi className="tabular-nums">{change}</bdi>
            </span>) : null}
        </div>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>);
});
StatCard.displayName = "StatCard";
