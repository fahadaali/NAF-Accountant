/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/dialogs.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { Button } from "./button.jsx";
import { Input } from "./input.jsx";
import { FieldMessage } from "./field.jsx";
import { RiyalSymbol } from "../currency/money.jsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "./dialog.jsx";
let enqueue = null;
/** يفتح نافذة تأكيد، ويَعِد بـ`true` إن اختار القارئ الفعل. بلا `DialogHost` يَعِد بـ`false`. */
function confirmDialog(options) {
    return new Promise((resolve) => {
        if (!enqueue)
            return resolve(false);
        enqueue({ ...options, kind: "confirm", resolve });
    });
}
/** يفتح نافذة تنبيهٍ بزرّ «إغلاق» واحد. */
function alertDialog(options) {
    return new Promise((resolve) => {
        if (!enqueue)
            return resolve();
        enqueue({ ...options, kind: "alert", resolve });
    });
}
/** يفتح نافذةً بحقلٍ واحد، ويَعِد بقيمته أو بـ`null` إن أُلغيت. */
function promptDialog(options) {
    return new Promise((resolve) => {
        if (!enqueue)
            return resolve(null);
        enqueue({ ...options, kind: "prompt", resolve });
    });
}
function DialogHost() {
    const [queue, setQueue] = React.useState([]);
    const current = queue[0] ?? null;
    const [value, setValue] = React.useState("");
    // القيمة تُعاد عند تبدّل الطلب أثناء الرسم لا في أثرٍ بعده،
    // فلا يُرسم الحقل لحظةً بقيمة الطلب السابق.
    const [shown, setShown] = React.useState(null);
    const [error, setError] = React.useState(null);
    const errorId = React.useId();
    if (current !== shown) {
        setShown(current);
        setValue(current?.kind === "prompt" ? (current.defaultValue ?? "") : "");
        setError(null);
    }
    React.useEffect(() => {
        enqueue = (request) => setQueue((q) => [...q, request]);
        return () => {
            enqueue = null;
        };
    }, []);
    const blocked = current?.kind === "prompt" && !!current.required && !value.trim();
    const finish = (answer) => {
        if (!current)
            return;
        if (answer && blocked)
            return;
        if (answer && current.kind === "prompt" && current.validate) {
            const problem = current.validate(value);
            if (problem) {
                setError(problem);
                return;
            }
        }
        if (current.kind === "confirm")
            current.resolve(answer);
        else if (current.kind === "alert")
            current.resolve();
        else
            current.resolve(answer ? value : null);
        setQueue((q) => (q[0] === current ? q.slice(1) : q));
    };
    return (<Dialog open={!!current} onOpenChange={(open) => !open && finish(false)}>
      {current && (<DialogContent>
          <form onSubmit={(event) => {
                event.preventDefault();
                finish(true);
            }} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{current.title}</DialogTitle>
              {current.description && <DialogDescription>{current.description}</DialogDescription>}
            </DialogHeader>

            {current.kind === "prompt" && (<div className="space-y-2">
              <label className="block space-y-2">
                <span className="block text-sm font-medium text-foreground">{current.fieldLabel}</span>
                <span className="relative block">
                  <Input autoFocus required={current.required} inputMode={current.amount ? "decimal" : undefined} value={value} onChange={(event) => {
                    setValue(event.target.value);
                    setError(null);
                }} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={current.amount ? "pe-10 tabular-nums" : undefined}/>
                  {current.amount && (<RiyalSymbol className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground"/>)}
                </span>
              </label>
              {error && (<FieldMessage id={errorId} tone="error">
                  {error}
                </FieldMessage>)}
              </div>)}

            <DialogFooter>
              {current.kind === "alert" ? (<Button type="submit">إغلاق</Button>) : (<>
                  <Button type="button" variant="outline" onClick={() => finish(false)}>
                    إلغاء
                  </Button>
                  <Button type="submit" disabled={blocked} variant={current.destructive ? "destructive" : "default"}>
                    {current.confirmLabel}
                  </Button>
                </>)}
            </DialogFooter>
          </form>
        </DialogContent>)}
    </Dialog>);
}
export { DialogHost, confirmDialog, alertDialog, promptDialog };
