"use client";
import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { GameCtx } from "@/games/types";

/** 1-second countdown that respects pause and mirrors to the HUD timer. */
export function useCountdown(ctx: GameCtx, seconds: number, active: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!active || ctx.paused) return;
    const t = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) { clearInterval(t); setTimeout(() => end.current(), 0); return 0; }
        if (l <= 4) sfx.tick();
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [active, ctx.paused]);
  const setHud = ctx.setHudTimer;
  useEffect(() => { setHud(active ? left : null); }, [left, active, setHud]);
  useEffect(() => () => setHud(null), [setHud]);
  return left;
}

export function TurnDone({ points, title, sub, onNext, emoji = "🎉", last }: { points: number; title?: string; sub?: string; onNext: () => void; emoji?: string; last?: boolean }) {
  return (
    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className="grid place-items-center py-8 text-center">
      <span className="emoji mb-2 text-[64px]" style={{ filter: "drop-shadow(0 12px 12px rgba(0,0,0,.18))" }}>{points > 0 ? emoji : "😅"}</span>
      <h3 className="text-[26px] font-extrabold">{title ?? (points > 0 ? "Nice one!" : "Better luck next time")}</h3>
      <p className="mt-1 font-mono text-[44px] font-bold">{points > 0 ? "+" : ""}{points}<span className="ml-1 text-[16px] text-ink2">pts</span></p>
      {sub && <p className="mt-1 max-w-xs text-[14.5px] text-ink2">{sub}</p>}
      <Button size="lg" className="mt-6 min-w-[200px]" onClick={onNext}>{last ? "See results" : "Continue"}</Button>
    </motion.div>
  );
}

/** Friends-as-judges rating (manual alternative to mic/camera scoring). */
export function StarRating({ onRate, label = "Friends: rate it" }: { onRate: (stars: number) => void; label?: string }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="text-center">
      <p className="mb-2 text-[14px] font-bold text-ink2">{label}</p>
      <div className="flex justify-center gap-1.5" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked="false" aria-label={`${n} star${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => { sfx.pop(); onRate(n); }} className="rounded-full p-1.5 transition active:scale-90">
            <Star className={cn("h-11 w-11 transition", n <= hover ? "fill-orange text-orange" : "fill-line text-line")} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function Prompt({ children, tint, className }: { children: React.ReactNode; tint: string; className?: string }) {
  return <div className={cn("rounded-[28px] p-6 text-center", className)} style={{ background: tint }}>{children}</div>;
}

export const OptionBtn = ({ label, onClick, state, disabled, emoji }: { label: string; onClick: () => void; state?: "right" | "wrong" | null; disabled?: boolean; emoji?: string }) => (
  <button
    onClick={onClick} disabled={disabled}
    className={cn("flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[20px] px-4 py-3 text-center text-[16px] font-extrabold transition active:scale-[0.97]",
      state === "right" ? "bg-[#2fd36b] text-white" : state === "wrong" ? "bg-coral text-white animate-shake" : "bg-white shadow-card ring-1 ring-line hover:-translate-y-0.5")}
  >
    {emoji && <span className="emoji text-[22px]">{emoji}</span>}{label}
  </button>
);
