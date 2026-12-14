"use client";

import { AlertCircle, Check, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "quiet" | "danger" };

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button type="button" className={`button ${variant} ${className}`} {...props}/>;
}

export function IconButton({ label, className = "", ...props }: ComponentProps<"button"> & { label: string }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} {...props}/>;
}

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-card border border-line p-gutter ${className}`} {...props}/>;
}

type FieldProps = { label: string; error?: string };
function Field({ label, error, children }: FieldProps & {
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  return <div className="grid min-w-0 gap-1.5">
    <label className="font-bold" htmlFor={id}>{label}</label>
    {children({ id, "aria-invalid": !!error, "aria-describedby": error ? id + "-error" : undefined })}
    {error && <p className="text-meta text-error" id={id + "-error"} role="alert">{error}</p>}
  </div>;
}

export function Input({ label, error, ...props }: FieldProps & Omit<ComponentProps<"input">, "id">) {
  return <Field label={label} error={error}>{attrs => <input {...props} {...attrs}/>}</Field>;
}

export function Select({ label, error, ...props }: FieldProps & Omit<ComponentProps<"select">, "id">) {
  return <Field label={label} error={error}>{attrs => <select {...props} {...attrs}/>}</Field>;
}

export function TextArea({ label, error, ...props }: FieldProps & Omit<ComponentProps<"textarea">, "id">) {
  return <Field label={label} error={error}>{attrs => <textarea {...props} {...attrs}/>}</Field>;
}

export function Checkbox({ label, ...props }: { label: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  return <label className="flex min-h-touch cursor-pointer items-center gap-3">
    <input {...props} type="checkbox" className="size-5 shrink-0 accent-success"/>
    <span className="min-w-0">{label}</span>
  </label>;
}

export function ProgressBar({ label, value, max }: { label: string; value: number; max: number }) {
  return <progress className="block h-2 w-full" aria-label={label} value={value} max={max}/>;
}

type OverlayProps = { title: string; onClose: () => void; children: ReactNode };

export function Dialog({ title, onClose, children, sheet = false }: OverlayProps & { sheet?: boolean }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} className={sheet ? "sheet" : ""}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === ref.current) onClose(); }}>
    <div className="dialog-body">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="section-title" id={id}>{title}</h2>
        <IconButton label="Close" onClick={onClose}><X/></IconButton>
      </div>
      {children}
    </div>
  </dialog>;
}

export function BottomSheet(props: OverlayProps) {
  return <Dialog {...props} sheet/>;
}

export function ConfirmationDialog({ onConfirm, confirmLabel, ...props }: OverlayProps & {
  onConfirm: () => void; confirmLabel: string;
}) {
  return <Dialog {...props}>
    {props.children}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <Button variant="quiet" onClick={props.onClose}>Cancel</Button>
      <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
    </div>
  </Dialog>;
}

export function Tabs({ label, items }: { label: string; items: { label: string; panel: ReactNode }[] }) {
  const [current, setCurrent] = useState(0);
  const id = useId();
  return <>
    <div role="tablist" aria-label={label} className="tabs">
      {items.map((item, i) => <button key={item.label} type="button" role="tab"
        id={id + "-tab" + i} aria-selected={current === i} aria-controls={id + "-panel" + i}
        tabIndex={current === i ? 0 : -1} onClick={() => setCurrent(i)}
        onKeyDown={event => {
          const count = items.length;
          const index = new Map([
            ["ArrowRight", (i + 1) % count], ["ArrowLeft", (i + count - 1) % count],
            ["Home", 0], ["End", count - 1],
          ]).get(event.key);
          if (index === undefined) return;
          event.preventDefault();
          setCurrent(index);
          document.getElementById(id + "-tab" + index)?.focus();
        }}>{item.label}</button>)}
    </div>
    {items.map((item, i) => <div key={item.label} id={id + "-panel" + i} role="tabpanel"
      aria-labelledby={id + "-tab" + i} hidden={i !== current} tabIndex={0}>{item.panel}</div>)}
  </>;
}

export function Toast({ message, dismiss }: { message: string; dismiss: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(dismiss, 5000);
    return () => clearTimeout(timeout);
  }, [message, dismiss]);
  return <div role="status" aria-atomic="true">
    {message && <div className="toast"><Check aria-hidden/>{message}
      <IconButton label="Dismiss" onClick={dismiss}><X size={18}/></IconButton></div>}
  </div>;
}

export function EmptyState({ art, title, children }: { art?: ReactNode; title: string; children: ReactNode }) {
  return <div className="empty">
    {art}
    <div><p className="font-extrabold">{title}</p><div className="mt-1 text-meta text-muted">{children}</div></div>
  </div>;
}

export function Skeleton({ label = "Loading" }: { label?: string }) {
  return <div role="status" className="grid gap-3 py-5">
    <span className="sr-only">{label}</span>
    <span className="h-5 w-1/3 rounded-full bg-line"/>
    <span className="h-4 w-full rounded-full bg-line"/>
  </div>;
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="grid justify-items-start gap-3">
    <p role="alert" className="flex gap-2 text-error"><AlertCircle className="shrink-0" aria-hidden/>{message}</p>
    <Button onClick={retry}>Try again</Button>
  </div>;
}
