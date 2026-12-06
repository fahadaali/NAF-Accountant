/* من سجلّ ناف: fahadaali/naf-ui — الملف registry/naf/ui/segmented-control.tsx.
   حُوّل من TypeScript إلى JavaScript آلياً (المنصة بلا TS) بـtypescript.transpileModule:
   حُذفت الأنواع وحدها، وعُدّلت مسارات الاستيراد. لا سطر منطق تغيّر.
   لا تعدّل هذا الملف — أي تغيير يحدث في السجلّ أولاً. */

"use client";
import * as React from "react";
import { cn } from "../lib/utils.js";
function SegmentedControlInner({ options, value, onValueChange, size = "md", iconSize, className, ...props }, ref) {
    const itemRefs = React.useRef([]);
    const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
    const checkedIndex = options.findIndex((o) => o.value === value);
    // المحطّة الواحدة في التاب: المختار، وإن لم يكن فأوّل خيارٍ متاح.
    const tabStop = checkedIndex >= 0 && !options[checkedIndex]?.disabled ? checkedIndex : enabled[0];
    const icon = iconSize ?? (size === "sm" ? 16 : 20);
    const move = (from, step) => {
        if (enabled.length === 0)
            return;
        let next;
        if (step === "first")
            next = enabled[0];
        else if (step === "last")
            next = enabled[enabled.length - 1];
        else {
            const pos = enabled.indexOf(from);
            next = enabled[(pos + step + enabled.length) % enabled.length];
        }
        const option = next === undefined ? undefined : options[next];
        if (next === undefined || !option)
            return;
        itemRefs.current[next]?.focus();
        onValueChange(option.value);
    };
    const onKeyDown = (event, index) => {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const forward = rtl ? "ArrowLeft" : "ArrowRight";
        const backward = rtl ? "ArrowRight" : "ArrowLeft";
        let step = null;
        if (event.key === forward || event.key === "ArrowDown")
            step = 1;
        else if (event.key === backward || event.key === "ArrowUp")
            step = -1;
        else if (event.key === "Home")
            step = "first";
        else if (event.key === "End")
            step = "last";
        if (step === null)
            return;
        event.preventDefault();
        move(index, step);
    };
    return (<div ref={ref} role="radiogroup" className={cn(
        // يتمرّر أفقياً داخل حاويته حين يضيق المكان (375): لا يفيض الصفحة، ولا
        // تُلفّ الخيارات سطرين. وحشوة p-1 تتّسع لحلقة التركيز فلا يقصّها التمرير.
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border bg-card p-1", size === "sm" ? "h-8" : "h-10", className)} {...props}>
      {options.map((option, index) => {
            const active = option.value === value;
            const Icon = option.icon;
            return (<button key={option.value} ref={(el) => {
                    itemRefs.current[index] = el;
                }} type="button" role="radio" aria-checked={active} aria-label={option.iconOnly ? option.label : undefined} title={option.iconOnly ? option.label : undefined} tabIndex={index === tabStop ? 0 : -1} disabled={option.disabled} onClick={() => onValueChange(option.value)} onKeyDown={(event) => onKeyDown(event, index)} className={cn("inline-flex h-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-colors", size === "sm" ? "text-xs" : "text-sm", option.iconOnly ? "aspect-square" : "px-3", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", "focus-visible:ring-offset-2 focus-visible:ring-offset-background", "disabled:pointer-events-none disabled:opacity-50", active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")}>
            {Icon ? <Icon size={icon} aria-hidden/> : null}
            {option.iconOnly ? null : option.label}
            {option.count != null && !option.iconOnly ? (<span className="tabular-nums">
                <bdi>{option.count}</bdi>
              </span>) : null}
          </button>);
        })}
    </div>);
}
export const SegmentedControl = React.forwardRef(SegmentedControlInner);
