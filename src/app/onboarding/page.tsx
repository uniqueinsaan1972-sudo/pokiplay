"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { Mascot } from "@/components/cards/Logo";
import { useApp } from "@/lib/store";
import { Avatar } from "@/components/cards/Avatar";

// PAGE 02 — Onboarding (3 screens)
function Art({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="relative grid h-full place-items-center">
        <div className="absolute h-64 w-64 rounded-full bg-brand/40 blur-3xl" />
        <motion.div initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 14 }}><Mascot mood="cool" size={240} className="drop-shadow-[0_18px_22px_rgba(15,168,152,.35)]" /></motion.div>
        {["🎮", "🎉", "😂", "⚡"].map((e, k) => (
          <motion.span key={k} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + k * 0.1, type: "spring" }} className="emoji absolute grid h-14 w-14 place-items-center rounded-2xl bg-white text-[30px] shadow-card"
            style={[{ left: "8%", top: "16%", rotate: "-10deg" }, { right: "8%", top: "20%", rotate: "9deg" }, { left: "12%", bottom: "14%", rotate: "8deg" }, { right: "12%", bottom: "12%", rotate: "-8deg" }][k]}>{e}</motion.span>
        ))}
      </div>
    );
  if (i === 1)
    return (
      <div className="grid h-full grid-cols-2 gap-3 p-2">
        {[{ e: "🦜", c: "#EEE8FF", t: "Voice" }, { e: "🧠", c: "#E4EEFF", t: "Brain" }, { e: "🎭", c: "#FFE6E8", t: "Party" }, { e: "⚔️", c: "#FFF6CC", t: "Battle" }].map((x, k) => (
          <motion.div key={x.t} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: k * 0.08, type: "spring", stiffness: 260, damping: 20 }}
            className="relative grid place-items-center rounded-[26px]" style={{ background: x.c, marginTop: k % 2 ? 22 : 0, marginBottom: k % 2 ? 0 : 22 }}>
            <span className="emoji text-[64px]" style={{ filter: "drop-shadow(0 12px 10px rgba(0,0,0,.15))" }}>{x.e}</span>
            <span className="absolute bottom-3 rounded-full bg-white/80 px-3 py-1 text-[12px] font-extrabold backdrop-blur">{x.t}</span>
          </motion.div>
        ))}
      </div>
    );
  return (
    <div className="relative grid h-full place-items-center">
      <div className="glass w-[86%] rounded-[28px] p-5">
        <p className="text-[12px] font-bold text-ink2">ROOM CODE</p>
        <p className="font-mono text-[34px] font-bold tracking-[0.18em]">K7P2QX</p>
        <div className="mt-3 flex -space-x-2">
          {(["🦊", "🐼", "🦄", "🐙"] as const).map((e, k) => <motion.span key={e} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + k * 0.12, type: "spring" }}><Avatar avatar={{ emoji: e, color: (["orange", "blue", "violet", "aqua"] as const)[k] }} size={46} ring /></motion.span>)}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand px-4 py-3 font-heading text-[14px] font-extrabold"><span>4 players ready</span><span>Start →</span></div>
      </div>
    </div>
  );
}

const SLIDES = [
  { t: "Meet POKIPLAY", d: "Party games for friends — quick to start, hard to put down." },
  { t: "Play creative challenges with friends", d: "17 mini-games: voice, brain, word, touch, party and battle." },
  { t: "Create rooms, invite friends and compete", d: "Share a code, get everyone ready and climb the leaderboard." },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const router = useRouter();
  const { finishOnboarding } = useApp();
  const done = () => { finishOnboarding(); router.push("/auth/signup"); };
  const skip = () => { finishOnboarding(); router.push("/auth/login"); };
  const last = i === SLIDES.length - 1;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-5 safe-top">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={i + 1} aria-label="Onboarding progress">
          {SLIDES.map((_, k) => <motion.span key={k} animate={{ width: k === i ? 28 : 8, backgroundColor: k <= i ? "#17191D" : "#E9EBEF" }} className="h-2 rounded-full" />)}
        </div>
        {!last && <button onClick={skip} className="rounded-full px-3 py-2 text-[14px] font-bold text-ink2 hover:text-ink">Skip</button>}
      </div>

      <motion.div className="relative my-6 flex-1" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
        onDragEnd={(_, info) => { if (info.offset.x < -60 && i < 2) setI(i + 1); if (info.offset.x > 60 && i > 0) setI(i - 1); }}>
        <AnimatePresence mode="wait">
          <motion.div key={i} className="absolute inset-0 rounded-[32px] bg-soft" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.28 }}>
            <Art i={i} />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          <h1 className="text-[34px] font-extrabold leading-[1.08]">{SLIDES[i].t}</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-ink2">{SLIDES[i].d}</p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-7">
        {last ? <Button size="lg" full onClick={done} icon={<ArrowRight className="h-5 w-5" />}>Get Started</Button> : <Button size="lg" variant="dark" full onClick={() => setI(i + 1)} icon={<ArrowRight className="h-5 w-5" />}>Next</Button>}
      </div>
    </main>
  );
}
