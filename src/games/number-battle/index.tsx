"use client";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

type Side = { text: string; value: number };
const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
function expr(): Side {
  const k = ri(0, 2);
  if (k === 0) { const a = ri(4, 40), b = ri(3, 30); return { text: `${a} + ${b}`, value: a + b }; }
  if (k === 1) { const a = ri(30, 90), b = ri(3, 29); return { text: `${a} − ${b}`, value: a - b }; }
  const a = ri(3, 12), b = ri(3, 9); return { text: `${a} × ${b}`, value: a * b };
}
function pair(): [Side, Side] { let a = expr(), b = expr(); while (a.value === b.value) b = expr(); return [a, b]; }

export default function NumberBattle({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const SEC = useContent().rules.battleSeconds;
  const [started, setStarted] = useState(false);
  const [q, setQ] = useState(pair);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [fb, setFb] = useState<{ side: 0 | 1; ok: boolean } | null>(null);
  const [done, setDone] = useState(false);
  const stats = useRef({ right: 0, total: 0 });

  const end = () => { if (done) return; ctx.award(ctx.player.id, score); setDone(true); };
  const left = useCountdown(ctx, SEC, started && !done, end);

  const choose = (i: 0 | 1) => {
    if (fb || ctx.paused || done) return;
    const ok = q[i].value > q[1 - i].value;
    stats.current.total++;
    if (ok) { stats.current.right++; setScore((s) => s + 10 + Math.min(streak, 5) * 2); setStreak((s) => s + 1); sfx.good(); } else { setScore((s) => Math.max(0, s - 5)); setStreak(0); sfx.bad(); }
    setFb({ side: i, ok });
    setTimeout(() => { setFb(null); setQ(pair()); }, 280);
  };

  if (done) return <TurnDone points={score} sub={`${stats.current.right}/${stats.current.total} correct`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="⚔️" />;
  if (!started) return (
    <div className="rounded-[32px] bg-white p-7 text-center shadow-card"><span className="emoji text-[64px]">⚔️</span><h2 className="mt-2 text-[26px] font-extrabold">Which is bigger?</h2><p className="mt-1 text-ink2">Tap the larger result. +10 right, −5 wrong. Streaks add bonus points. {SEC} seconds.</p>
      <Button size="lg" full className="mt-5" onClick={() => setStarted(true)} style={{ background: c.solid, color: c.ink }}>Battle!</Button></div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1"><span className="rounded-full bg-ink px-3.5 py-1.5 font-mono text-[15px] font-bold text-white">{score} pts</span>{streak > 1 && <span className="rounded-full bg-orange px-3 py-1.5 text-[13px] font-extrabold">🔥 x{streak}</span>}</div>
      <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden><motion.div className="h-full" style={{ background: left <= 5 ? "#FF6B72" : c.solid }} animate={{ width: `${(left / SEC) * 100}%` }} transition={{ ease: "linear", duration: 1 }} /></div>
      <div className="grid grid-cols-2 gap-3">
        {([0, 1] as const).map((i) => (
          <motion.button key={q[0].text + q[1].text + i} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} whileTap={{ scale: 0.94 }} onClick={() => choose(i)} aria-label={`Choose ${q[i].text}`}
            className={cn("grid aspect-[3/4] place-items-center rounded-[32px] p-3 font-mono text-[34px] font-bold shadow-card transition-colors", fb?.side === i ? (fb.ok ? "bg-[#2fd36b] text-white" : "bg-coral text-white") : "bg-white")}>
            {q[i].text}
            <span className="text-[13px] font-extrabold text-ink2" aria-hidden>{fb && fb.side === i ? `= ${q[i].value}` : "tap"}</span>
          </motion.button>))}
      </div>
      <p className="text-center text-[13px] font-bold text-ink2">VS</p>
    </div>
  );
}
