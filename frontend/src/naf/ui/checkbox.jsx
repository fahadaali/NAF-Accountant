/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/checkbox.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

import * as React from "react";
import { cn } from "../lib/utils.js";
const Checkbox = React.forwardRef(({ className, indeterminate = false, ...props }, forwardedRef) => {
    const innerRef = React.useRef(null);
    React.useImperativeHandle(forwardedRef, () => innerRef.current);
    React.useEffect(() => {
        if (innerRef.current)
            innerRef.current.indeterminate = indeterminate;
    }, [indeterminate]);
    return (<input ref={innerRef} type="checkbox" className={cn("peer size-4 shrink-0 cursor-pointer rounded-sm accent-primary", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", "focus-visible:ring-offset-2 focus-visible:ring-offset-background", "disabled:cursor-not-allowed disabled:opacity-50", className)} {...props}/>);
});
Checkbox.displayName = "Checkbox";
export { Checkbox };
