"use client";
import React, { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

export function Chip({ active, children, onClick, color, className }: { active?: boolean; children: React.ReactNode; onClick?: () => void; color?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-bold transition active:scale-95",
        active ? "bg-ink text-white shadow-card" : "bg-surface text-ink hover:bg-[#e7eaef]",
        className
      )}
      style={active && color ? { background: color, color: "#17191D" } : undefined}
    >
      {children}
    </button>
  );
}

export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-[22px] font-extrabold md:text-[28px]">{title}</h2>
      {action && href && <a href={href} className="text-[14px] font-bold text-ink2 hover:text-ink">{action}</a>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-2xl", className)} aria-hidden />;
}

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const rounded = useTransform(mv, (v) => Math.round(v));
  useEffect(() => { const c = animate(mv, value, { type: "spring", stiffness: 140, damping: 18 }); return () => c.stop(); }, [value, mv]);
  return <motion.span className={cn("tabular", className)}>{rounded}</motion.span>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300", checked ? "bg-[#2fd36b]" : "bg-[#dfe2e8]")}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={cn("absolute top-[3px] h-6 w-6 rounded-full bg-white shadow-md", checked ? "right-[3px]" : "left-[3px]")} />
    </button>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-ink2">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1.5 block text-[13px] font-semibold text-[#D6343C]">{error}</span> : hint ? <span className="mt-1.5 block text-[12.5px] text-ink2">{hint}</span> : null}
    </label>
  );
}

export const inputCls = "h-[52px] w-full rounded-[16px] border border-transparent bg-surface px-4 text-[16px] font-semibold text-ink placeholder:font-medium placeholder:text-[#a2a8b2] outline-none transition focus:border-ink/15 focus:bg-white focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_45%,transparent)]";

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; className?: string }) {
  return (
    <div role="tablist" className={cn("relative flex rounded-full bg-surface p-1", className)}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)} className={cn("relative z-10 h-10 flex-1 rounded-full px-3 text-[14px] font-extrabold transition-colors", value === o.id ? "text-ink" : "text-ink2")}>
          {value === o.id && <motion.span layoutId={`seg-${options.map((x) => x.id).join("")}`} className="absolute inset-0 -z-10 rounded-full bg-white shadow-card" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ emoji, title, body, children }: { emoji: string; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-card bg-soft px-6 py-12 text-center">
      <span className="emoji mb-3 text-[56px]" style={{ filter: "drop-shadow(0 10px 10px rgba(0,0,0,.12))" }}>{emoji}</span>
      <h3 className="text-[20px] font-extrabold">{title}</h3>
      <p className="mt-1 max-w-xs text-[14.5px] text-ink2">{body}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
