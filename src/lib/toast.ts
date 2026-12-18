"use client";
export type ToastItem = { id: number; text: string; emoji?: string };
type L = (t: ToastItem) => void;
const listeners = new Set<L>();
let n = 0;
export const subscribeToast = (l: L) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const toast = (text: string, emoji?: string) => {
  const t = { id: ++n, text, emoji };
  listeners.forEach((l) => l(t));
};
