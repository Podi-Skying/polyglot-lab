"use client";

import { forwardRef } from "react";

export function Card({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white hover:opacity-90 dark:text-slate-900",
  secondary: "border border-border bg-surface text-text hover:bg-surface-muted",
  ghost: "text-muted hover:bg-surface-muted hover:text-text",
  danger: "border border-error/40 text-error hover:bg-error/10",
};

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" }
>(function Button({ variant = "secondary", size = "md", className = "", ...props }, ref) {
  const sizing = size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-sm";
  return (
    <button
      ref={ref}
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition duration-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${sizing} ${variants[variant]} ${className}`}
      {...props}
    />
  );
});

export function ProgressBar({
  value,
  max,
  color = "var(--primary)",
  label,
  className = "",
}: {
  value: number;
  max: number;
  color?: string;
  label: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-muted ${className}`}
    >
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none";

export function LanguageDot({ color, className = "" }: { color: string; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${className}`} style={{ background: color }} />;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "warning" | "error"; children: React.ReactNode }) {
  const tones = {
    info: "border-primary/30 bg-primary/5 text-text",
    success: "border-success/30 bg-success/10 text-text",
    warning: "border-warning/40 bg-warning/10 text-text",
    error: "border-error/30 bg-error/10 text-error",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-3 py-2 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function formatMinutes(raw: number, t: { hoursShort: string; minShort: string }): string {
  const min = Math.round(raw);
  if (min < 60) return `${min} ${t.minShort}`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} ${t.hoursShort} ${m} ${t.minShort}` : `${h} ${t.hoursShort}`;
}

export const textareaClass =
  "min-h-24 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none";

export function Badge({ children, tone = "muted", className = "" }: { children: React.ReactNode; tone?: "muted" | "primary" | "success" | "warning" | "error"; className?: string }) {
  const tones = {
    muted: "bg-surface-muted text-muted",
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    error: "bg-error/10 text-error",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>{children}</span>;
}

export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { key: K; label: string; count?: number }[];
  value: K;
  onChange: (k: K) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={value === tab.key}
          onClick={() => onChange(tab.key)}
          className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${
            value === tab.key ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && <span className="tabular-nums text-xs text-muted">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Select<V extends string>({
  id,
  value,
  onChange,
  options,
  className = "",
  ariaLabel,
}: {
  id?: string;
  value: V;
  onChange: (v: V) => void;
  options: { value: V; label: string }[];
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <select id={id} aria-label={ariaLabel} className={`${inputClass} ${className}`} value={value} onChange={(e) => onChange(e.target.value as V)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Safe external link: http(s) only, opens in a new tab, marked as external. */
export function ExternalLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const safe = /^https?:\/\//i.test(href);
  if (!safe) return <span className={className}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`text-primary hover:underline ${className}`}>
      {children} <span aria-hidden>↗</span>
    </a>
  );
}

/** A card that opens to show secondary content ("show the common path first, advanced options one level deeper"). */
export function Disclosure({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border border-border bg-surface shadow-sm">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-base font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="px-5 pb-5 sm:px-6">{children}</div>
    </details>
  );
}
