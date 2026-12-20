"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mascot, Wordmark } from "@/components/cards/Logo";
import { useApp } from "@/lib/store";

// PAGE 01 — Splash
export default function Splash() {
  const { ready, user, onboarded } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => router.replace(user ? "/home" : onboarded ? "/auth/login" : "/onboarding"), 1900);
    return () => clearTimeout(t);
  }, [ready, user, onboarded, router]);

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-white px-6">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand/30 blur-3xl" aria-hidden />
      <div className="relative flex flex-col items-center text-center">
        <motion.div initial={{ scale: 0.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
          <Mascot mood="wink" size={230} className="drop-shadow-[0_22px_26px_rgba(15,168,152,.35)]" />
        </motion.div>
        <motion.h1 initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.5 }} className="mt-5 text-ink" aria-label="POKIPLAY"><Wordmark height={40} /></motion.h1>
        <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45, duration: 0.5 }} className="mt-1 text-[13px] font-extrabold tracking-[0.28em] text-ink2">PLAY. LAUGH. REPEAT.</motion.p>
        <div className="mt-10 h-1.5 w-28 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Loading">
          <motion.div className="h-full rounded-full bg-accent" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ delay: 0.3, duration: 1.4, ease: "easeInOut" }} />
        </div>
      </div>
    </main>
  );
}
