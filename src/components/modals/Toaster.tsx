"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { subscribeToast, type ToastItem } from "@/lib/toast";

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => subscribeToast((t) => {
    setItems((s) => [...s.slice(-2), t]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== t.id)), 2600);
  }), []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[120] flex flex-col items-center gap-2 safe-top" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} layout initial={{ y: -30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0, scale: 0.95 }} transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-bold">
            {t.emoji && <span className="emoji text-[18px]">{t.emoji}</span>}{t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
