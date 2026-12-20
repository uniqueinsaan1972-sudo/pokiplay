"use client";
import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  gray: "bg-surface text-ink2", brand: "bg-brand-tint text-[#0A6B60]", blue: "bg-blue-tint text-[#1f5fd1]", coral: "bg-coral-tint text-[#B8262E]",
  orange: "bg-orange-tint text-[#a8530a]", violet: "bg-violet-tint text-[#5b3bc4]", aqua: "bg-aqua-tint text-[#0f7d75]",
};
export type Tone = keyof typeof TONES;
export const Badge = ({ tone = "gray", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-extrabold", TONES[tone], className)}>{children}</span>
);
export const Card = ({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-[24px] border border-line bg-white p-4 shadow-card md:p-5", className)}>
    {(title || action) && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-[16px] font-extrabold">{title}</h2>{action}</div>}
    {children}
  </section>
);
export const Stat = ({ label, value, sub, tone = "gray", icon }: { label: string; value: React.ReactNode; sub?: string; tone?: Tone; icon?: React.ReactNode }) => (
  <div className="rounded-[22px] border border-line bg-white p-4 shadow-card">
    <div className="flex items-center justify-between"><p className="text-[13px] font-bold text-ink2">{label}</p><span className={cn("grid h-9 w-9 place-items-center rounded-xl", TONES[tone])}>{icon}</span></div>
    <p className="mt-2 font-display text-[30px] font-extrabold leading-none">{value}</p>
    {sub && <p className="mt-1.5 text-[12.5px] text-ink2">{sub}</p>}
  </div>
);
export const PageTitle = ({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-[26px] font-extrabold md:text-[32px]">{title}</h1>{sub && <p className="mt-1 text-[14.5px] text-ink2">{sub}</p>}</div>{action}</div>
);
export const smallInput = "h-11 w-full min-w-0 rounded-[14px] border border-line bg-white px-3 text-[15px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-[#a2a8b2] focus:border-ink/25 focus:shadow-[0_0_0_3px_rgba(23,212,192,.45)]";

export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.aside role="dialog" aria-modal="true" aria-label={title} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative flex h-full w-full max-w-[480px] flex-col overflow-hidden bg-white shadow-lift">
            <header className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="text-[18px] font-extrabold">{title}</h2>
              <button aria-label="Close" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface"><X className="h-5 w-5" /></button></header>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
