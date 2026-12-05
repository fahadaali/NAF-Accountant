/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/spinner.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "../lib/utils.js";
const Spinner = React.forwardRef(({ className, label, ...props }, ref) => (<LoaderCircle ref={ref} role={label ? "status" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} className={cn("size-5 shrink-0 animate-spin motion-reduce:animate-none", className)} {...props}/>));
Spinner.displayName = "Spinner";
export { Spinner };
