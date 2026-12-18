"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TurnDone } from "@/games/shared";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const points = (ms: number) => (ms < 200 ? 15 : ms < 250 ? 12 : ms < 300 ? 10 : ms < 400 ? 7 : ms < 600 ? 4 : 1);

export default function ReactionRace({ ctx }: { ctx: GameCtx; game: GameMeta }) {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "early" | "result">("idle");
  const [ms, setMs] = useState(0);
  const [pts, setPts] = useState(0);
  const [done, setDone] = useState(false);
  const t0 = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const arm = () => { setPhase("wait"); timer.current = setTimeout(() => { t0.current = performance.now(); setPhase("go"); sfx.go(); }, 1500 + Math.random() * 3500); };

  const tap = () => {
    if (ctx.paused) return;
    if (phase === "idle") return arm();
    if (phase === "wait") { clearTimeout(timer.current); setPhase("early"); sfx.bad(); return; }
    if (phase === "go") { const t = Math.round(performance.now() - t0.current); setMs(t); const p = points(t); setPts(p); ctx.award(ctx.player.id, p, `${t} ms`); setPhase("result"); sfx.good(); return; }
    if (phase === "early") { ctx.award(ctx.player.id, 0, "False start"); setDone(true); }
    if (phase === "result") setDone(true);
  };

  if (done) return <TurnDone points={pts} title={phase === "early" ? "False start!" : ms < 250 ? "Lightning! ⚡" : "Solid reflexes"} sub={phase === "early" ? "You tapped before it turned green." : `${ms} ms reaction time`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🏁" />;

  const cfg = {
    idle: { bg: "#17191D", fg: "#fff", t: "Tap to arm", s: "Then wait for GREEN" },
    wait: { bg: "#FF6B72", fg: "#fff", t: "Wait for it…", s: "Don't tap yet" },
    go: { bg: "#2fd36b", fg: "#fff", t: "TAP NOW!", s: "" },
    early: { bg: "#FF9C43", fg: "#17191D", t: "Too soon!", s: "Tap to continue" },
    result: { bg: "#B9F500", fg: "#17191D", t: `${ms} ms`, s: `+${pts} points · tap to continue` },
  }[phase];

  return (
    <motion.button onPointerDown={tap} aria-live="assertive" className={cn("grid h-[62dvh] min-h-[380px] w-full touch-none select-none place-items-center rounded-[36px] p-6 text-center shadow-lift transition-colors", phase === "go" ? "duration-0" : "duration-200")} style={{ background: cfg.bg, color: cfg.fg }} animate={{ scale: phase === "go" ? 1.02 : 1 }}>
      <div><span className="emoji block text-[72px]">{phase === "go" ? "⚡" : phase === "wait" ? "✋" : phase === "early" ? "😬" : phase === "result" ? "🏆" : "🏁"}</span>
        <p className={cn("mt-2 font-extrabold leading-none", phase === "result" ? "font-mono text-[64px]" : "text-[40px]")}>{cfg.t}</p>
        <p className="mt-2 text-[16px] font-semibold opacity-80">{cfg.s}</p></div>
    </motion.button>
  );
}
