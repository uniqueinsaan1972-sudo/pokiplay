"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { TurnDone } from "@/games/shared";
import { tone, sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const TILES = ["#FF6B72", "#FF9C43", "#FFD60A", "#45D9CE", "#4388FF", "#9875FF", "#FF6B72", "#45D9CE", "#FF9C43"];
const FREQ = [262, 294, 330, 349, 392, 440, 494, 523, 587];

export default function MemoryMaster({ ctx }: { ctx: GameCtx; game: GameMeta }) {
  const [seq, setSeq] = useState<number[]>([]);
  const [phase, setPhase] = useState<"intro" | "show" | "input" | "over">("intro");
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const level = seq.length - 1; // levels cleared so far when over
  const cleared = Math.max(0, phase === "over" ? seq.length - 1 : level);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const play = useCallback((s: number[]) => {
    clear(); setPhase("show"); setStep(0);
    s.forEach((t, i) => {
      timers.current.push(setTimeout(() => { setLit(t); tone(FREQ[t], 0.3, "triangle", 0.2); }, 700 + i * 650));
      timers.current.push(setTimeout(() => setLit(null), 700 + i * 650 + 420));
    });
    timers.current.push(setTimeout(() => setPhase("input"), 700 + s.length * 650));
  }, []);

  const begin = () => { const s = [Math.floor(Math.random() * 9), Math.floor(Math.random() * 9)]; setSeq(s); play(s); };

  const tap = (i: number) => {
    if (phase !== "input" || ctx.paused) return;
    setLit(i); tone(FREQ[i], 0.2, "triangle", 0.2); setTimeout(() => setLit(null), 180);
    if (i !== seq[step]) { setWrong(i); sfx.bad(); setPhase("over"); const pts = (seq.length - 2) * 5; ctx.award(ctx.player.id, pts); return; }
    if (step + 1 === seq.length) { sfx.good(); const next = [...seq, Math.floor(Math.random() * 9)]; setSeq(next); setTimeout(() => play(next), 600); } else setStep(step + 1);
  };

  if (phase === "over") { const pts = (seq.length - 2) * 5; return <TurnDone points={pts} sub={`You cleared ${seq.length - 2} level${seq.length - 2 === 1 ? "" : "s"}.`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🧠" title={seq.length - 2 >= 5 ? "Elephant memory!" : "Good try!"} />; }
  void cleared; void wrong;

  return (
    <div className="space-y-4">
      <div className="rounded-[28px] bg-white p-4 text-center shadow-card">
        <p className="text-[13px] font-extrabold tracking-widest text-ink2">{phase === "intro" ? "READY?" : phase === "show" ? "WATCH CAREFULLY" : "YOUR TURN — REPEAT IT"}</p>
        <p className="font-mono text-[28px] font-bold">Level {Math.max(1, seq.length - 1)}{phase === "input" && <span className="ml-2 text-[16px] text-ink2">{step}/{seq.length}</span>}</p>
      </div>
      <div className="grid grid-cols-3 gap-3 rounded-[32px] bg-white p-3 shadow-card">
        {TILES.map((col, i) => (
          <motion.button key={i} onClick={() => tap(i)} disabled={phase !== "input"} aria-label={`Tile ${i + 1}`} whileTap={{ scale: 0.92 }}
            animate={{ scale: lit === i ? 1.08 : 1, opacity: lit === i ? 1 : phase === "show" ? 0.45 : 0.9 }} transition={{ duration: 0.12 }}
            className={cn("aspect-square rounded-[22px] transition-shadow", lit === i && "shadow-lift ring-4 ring-white")} style={{ background: col, filter: lit === i ? "brightness(1.15) saturate(1.2)" : undefined }} />
        ))}
      </div>
      {phase === "intro" && <Button size="lg" full onClick={begin}>Start</Button>}
    </div>
  );
}
