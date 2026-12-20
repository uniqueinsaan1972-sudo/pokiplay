"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

type A = "say" | "clap" | "jump" | "both";
const ACTIONS: { id: A; label: string; emoji: string; tint: string }[] = [
  { id: "say", label: "Say it", emoji: "🗣️", tint: "#E4EEFF" }, { id: "clap", label: "Clap", emoji: "👏", tint: "#FFE6E8" },
  { id: "jump", label: "Jump", emoji: "🤸", tint: "#FFEEDB" }, { id: "both", label: "Both!", emoji: "🎉", tint: "#D9FAF6" },
];
const correct = (n: number, a: number, b: number): A => (n % a === 0 && n % b === 0 ? "both" : n % a === 0 ? "clap" : n % b === 0 ? "jump" : "say");

export default function CountAction({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const { clapEvery: CA, jumpEvery: JB, countSeconds: SEC } = useContent().rules;
  const [started, setStarted] = useState(false);
  const [n, setN] = useState(() => 1 + Math.floor(Math.random() * 8));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const [done, setDone] = useState(false);
  const total = useRef(0);
  const right = useRef(0);

  const end = () => { if (done) return; ctx.award(ctx.player.id, score); setDone(true); };
  const left = useCountdown(ctx, SEC, started && !done, end);

  const tap = (a: A) => {
    if (ctx.paused || done) return;
    total.current++;
    if (a === correct(n, CA, JB)) { const gain = 10 + Math.min(streak, 5); right.current++; setScore((s) => s + gain); setStreak((s) => s + 1); setFlash("ok"); sfx.good(); }
    else { setScore((s) => Math.max(0, s - 5)); setStreak(0); setFlash("bad"); sfx.bad(); }
    setTimeout(() => setFlash(null), 250);
    setN((x) => x + 1);
  };

  if (done) return <TurnDone points={score} sub={`${right.current} correct of ${total.current} · keep that rhythm!`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="👏" />;

  if (!started)
    return (
      <div className="rounded-[32px] bg-white p-6 text-center shadow-card">
        <h2 className="text-[24px] font-extrabold">The rules</h2>
        <div className="mt-4 grid gap-2 text-left">
          {[[`Multiple of ${CA}`, "👏 Clap"], [`Multiple of ${JB}`, "🤸 Jump"], ["Multiple of both", "🎉 Both!"], ["Anything else", "🗣️ Say the number"]].map(([a, b]) => (
            <div key={a} className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3"><span className="font-bold text-ink2">{a}</span><span className="emoji font-extrabold text-ink">{b}</span></div>))}
        </div>
        <p className="mt-3 text-[13.5px] text-ink2">Do the action out loud <i>and</i> tap it. {SEC} seconds. Go!</p>
        <Button size="lg" full className="mt-5" onClick={() => setStarted(true)} style={{ background: c.solid, color: c.ink }}>Start counting</Button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className={cn("relative grid h-52 place-items-center overflow-hidden rounded-[32px] transition-colors duration-150", flash === "ok" ? "bg-[#DDF8E7]" : flash === "bad" ? "bg-coral-tint" : "bg-white shadow-card")}>
        <AnimatePresence mode="popLayout"><motion.span key={n} initial={{ y: 40, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 24 }} className="font-mono text-[104px] font-bold leading-none">{n}</motion.span></AnimatePresence>
        <span className="absolute left-4 top-3 rounded-full bg-ink px-3 py-1 font-mono text-[13px] font-bold text-white">{score} pts</span>
        {streak > 1 && <span className="absolute right-4 top-3 rounded-full bg-orange px-3 py-1 text-[13px] font-extrabold">🔥 {streak}</span>}
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-line"><motion.div className="h-full" style={{ background: c.solid }} animate={{ width: `${(left / SEC) * 100}%` }} transition={{ ease: "linear", duration: 1 }} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">{ACTIONS.map((a) => (
        <button key={a.id} onClick={() => tap(a.id)} className="flex h-24 flex-col items-center justify-center gap-1 rounded-[26px] text-[17px] font-extrabold shadow-card transition active:scale-90" style={{ background: a.tint }}>
          <span className="emoji text-[34px]">{a.emoji}</span>{a.label}</button>))}</div>
    </div>
  );
}
