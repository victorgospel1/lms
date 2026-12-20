"use client";
import { useEffect, useId, useState } from "react";
import { initials } from "@/lib/hooks";
import { CountUp } from "@/components/motion";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Button({ variant = "primary", size = "md", className, loading, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger" | "soft"; size?: "sm" | "md"; loading?: boolean }) {
  const v = {
    primary: "bg-ink text-white hover:bg-black/80",
    ghost: "text-ink hover:bg-black/5",
    outline: "border border-line bg-white text-ink hover:bg-black/[0.03]",
    soft: "bg-brand-soft text-brand-dark hover:bg-mint/70",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return (
    <button {...p} disabled={p.disabled || loading} className={cx("inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:cursor-not-allowed disabled:opacity-50", size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm", v, className)}>
      {loading && <i className="fa-solid fa-circle-notch fa-spin" />}
      {children}
    </button>
  );
}

export const IconButton = ({ icon, label, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; label: string }) => (
  <button {...p} aria-label={label} title={label} className={cx("grid h-9 w-9 place-items-center rounded-full bg-black/[0.04] text-sm text-ink transition hover:bg-black/10", className)}>
    <i className={`fa-solid ${icon}`} />
  </button>
);

export function Card({ className, children, tone = "white" }: { className?: string; children: React.ReactNode; tone?: "white" | "mint" | "dashed" | "sand" | "sky" | "ink" }) {
  const t = { white: "border border-line bg-white", mint: "bg-mint", dashed: "border border-dashed border-black/15 bg-transparent", sand: "bg-sand", sky: "bg-sky", ink: "bg-ink text-white" }[tone];
  return <div className={cx("anim-up rounded-2xl p-5", t, className)}>{children}</div>;
}

export function Avatar({ name, size = 36, className, src }: { name: string; size?: number; className?: string; src?: string }) {
  const palette = ["#fff0a3", "#ffdcc2", "#dbe6ff", "#ffe27a", "#c9d9ff", "#ffc9a3"];
  const bg = palette[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % palette.length];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} width={size} height={size} className={cx("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span className={cx("grid shrink-0 place-items-center rounded-full font-medium text-ink/80", className)} style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }}>
      {initials(name) || "?"}
    </span>
  );
}

export function Badge({ tone = "gray", children }: { tone?: "gray" | "green" | "red" | "yellow" | "blue"; children: React.ReactNode }) {
  const t = { gray: "bg-black/5 text-ink/70", green: "bg-emerald-100 text-emerald-800", red: "bg-red-100 text-red-700", yellow: "bg-sand text-amber-900", blue: "bg-sky text-sky-900" }[tone];
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium", t)}>{children}</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <i className="fa-solid fa-circle-notch fa-spin" /> {label ?? "Loading…"}
    </div>
  );
}

export function Empty({ icon = "fa-inbox", title, hint, action }: { icon?: string; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand"><i className={`fa-solid ${icon}`} /></span>
      <p className="mt-1 text-sm font-medium">{title}</p>
      {hint && <p className="max-w-sm text-xs text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function PageTitle({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-medium tracking-tight md:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between first:mt-0">
      <h2 className="text-xl font-medium tracking-tight">{title}</h2>
      <div className="text-sm">{right}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean; footer?: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-bg no-print fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx("modal-box flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-medium">{title}</h3>
          <IconButton icon="fa-xmark" label="Close" onClick={onClose} />
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, title, body, confirmLabel = "Delete", onConfirm, onClose }: { open: boolean; title: string; body: string; confirmLabel?: string; onConfirm: () => void | Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={title} footer={
      <>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmLabel}</Button>
      </>
    }>
      <p className="text-sm text-muted">{body}</p>
    </Modal>
  );
}

const field = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-black/[0.03]";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-ink/70">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}
export const Input = ({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(field, className)} />;
export const Select = ({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(field, "pr-8", className)}>{children}</select>;
export const Textarea = ({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(field, "min-h-24 resize-y", className)} />;

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-black/[0.04] p-1">
      {items.map((i) => (
        <button key={i.id} onClick={() => onChange(i.id)} className={cx("rounded-xl px-3.5 py-1.5 text-sm transition", value === i.id ? "bg-white font-medium shadow-sm" : "text-muted hover:text-ink")}>
          {i.label}{i.count !== undefined && <span className="ml-1.5 text-xs text-muted">{i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-line bg-white">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            {head.map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="rows-in [&>tr]:border-b [&>tr]:border-line/70 [&>tr:last-child]:border-0 [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

/** Top row stat cards: black, light grey and accent, with an icon, a big light number and an arrow link. */
export function Stat({ label, value, unit, tone = "white", foot, chip, right, icon = "fa-chart-simple", href }: { label: string; value: React.ReactNode; unit?: string; tone?: "white" | "mint" | "dashed" | "sand" | "sky"; foot?: React.ReactNode; chip?: React.ReactNode; right?: React.ReactNode; icon?: string; href?: string }) {
  const k = tone === "mint" ? "ink" : tone === "dashed" ? "accent" : "light";
  const box = { ink: "bg-brand text-white", light: "bg-light text-ink", accent: "bg-accent text-ink" }[k];
  const ico = { ink: "bg-accent text-ink", light: "bg-orange text-white", accent: "bg-ink text-accent" }[k];
  const num = k === "ink" ? "text-accent" : "";
  const arrow = { ink: "bg-white/15 text-white", light: "bg-white text-ink", accent: "bg-white/50 text-ink" }[k];
  const inner = (
    <div className={cx("anim-scale flex h-full min-h-[170px] flex-col justify-between rounded-3xl p-5", box)}>
      <div className="flex items-start justify-between">
        <span className={cx("grid h-11 w-11 place-items-center rounded-xl text-base", ico)}><i className={`fa-solid ${icon}`} /></span>
        <i className="fa-solid fa-ellipsis-vertical px-1 text-sm opacity-80" />
      </div>
      <div>
        <p className="font-display mt-4 text-lg">{label}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <div className={cx("font-display flex items-end text-[60px] font-light leading-none tracking-tight", num)}><CountUp value={value} />{unit && <span className="ml-1 text-xl opacity-60">{unit}</span>}{(chip ?? right) && <span className="ml-2 text-base font-normal tracking-normal">{chip ?? right}</span>}</div>
          {href && <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm", arrow)}><i className="fa-solid fa-arrow-up rotate-45 text-xs" /></span>}
        </div>
        {foot && <div className="mt-3 text-xs opacity-70">{foot}</div>}
      </div>
    </div>
  );
  return href ? <a href={href} className="lift block h-full rounded-3xl">{inner}</a> : inner;
}

export function ProgressBar({ value, segments = 3 }: { value: number; segments?: number }) {
  const filled = (Math.max(0, Math.min(100, value)) / 100) * segments;
  return (
    <div className="flex gap-1">
      {Array.from({ length: segments }).map((_, i) => (
        <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
          <span className="grow-x block h-full rounded-full bg-orange" style={{ width: `${Math.max(0, Math.min(1, filled - i)) * 100}%` }} />
        </span>
      ))}
    </div>
  );
}

export function InfoTile({ icon, tone, title, sub, right, href, onClick }: { icon: string; tone: "mint" | "sand" | "sky"; title: string; sub: string; right?: React.ReactNode; href?: string; onClick?: () => void }) {
  const bg = { mint: "bg-mint", sand: "bg-sand", sky: "bg-sky" }[tone];
  const inner = (
    <>
      <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm text-ink/70", bg)}><i className={`fa-solid ${icon}`} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">{sub}</span>
        <span className="block truncate text-sm font-medium">{title}</span>
      </span>
      {right}
    </>
  );
  const cls = "anim-up lift flex items-center gap-3 rounded-2xl border border-line bg-white p-4";
  if (href) return <a href={href} className={cls}>{inner}</a>;
  return <div onClick={onClick} className={cls}>{inner}</div>;
}

export function usePersistentId() {
  return useId();
}
