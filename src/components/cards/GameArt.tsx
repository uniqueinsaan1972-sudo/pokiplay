"use client";
import React from "react";
import { ACCENTS } from "@/config/theme";
import type { GameMeta } from "@/types";
import { cn } from "@/lib/utils";
import { useContent } from "@/lib/content";

/** Original per-game artwork: tinted scene + motif + 3D-ish emoji. Every game gets its own composition. */
function Motif({ m, c }: { m: GameMeta["motif"]; c: string }) {
  const common = { fill: "none", stroke: c, strokeWidth: 3, opacity: 0.35 } as const;
  switch (m) {
    case "rings": return (<g><circle cx="80%" cy="25%" r="70" {...common} /><circle cx="80%" cy="25%" r="40" {...common} /><circle cx="15%" cy="85%" r="50" {...common} /></g>);
    case "grid": return (<g>{[0, 1, 2].map((i) => [0, 1, 2].map((j) => <rect key={`${i}${j}`} x={`${58 + i * 13}%`} y={`${8 + j * 15}%`} width="9%" height="11%" rx="6" fill={c} opacity={0.18 + ((i + j) % 3) * 0.12} />))}</g>);
    case "waves": return (<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="none">{[0, 1, 2, 3].map((i) => <path key={i} d={`M0 ${210 + i * 24} Q 100 ${186 + i * 24} 200 ${210 + i * 24} T 400 ${210 + i * 24}`} fill="none" stroke={c} strokeWidth={3} vectorEffect="non-scaling-stroke" opacity={0.4 - i * 0.07} />)}</svg>);
    case "dots": return (<g fill={c}>{Array.from({ length: 28 }).map((_, i) => <circle key={i} cx={`${60 + (i % 7) * 5.5}%`} cy={`${10 + Math.floor(i / 7) * 9}%`} r={3 + (i % 3)} opacity={0.3} />)}</g>);
    case "burst": return (<g stroke={c} strokeWidth="5" strokeLinecap="round" opacity="0.35">{Array.from({ length: 10 }).map((_, i) => { const a = (i / 10) * Math.PI * 2; return <line key={i} x1={`${78 + Math.cos(a) * 9}%`} y1={`${28 + Math.sin(a) * 15}%`} x2={`${78 + Math.cos(a) * 17}%`} y2={`${28 + Math.sin(a) * 28}%`} />; })}</g>);
    case "stripes": return (<g stroke={c} strokeWidth="14" opacity="0.18">{[0, 1, 2, 3, 4].map((i) => <line key={i} x1={`${20 + i * 20}%`} y1="-10%" x2={`${-10 + i * 20}%`} y2="110%" />)}</g>);
    case "blobs": return (<g fill={c}><circle cx="85%" cy="20%" r="46" opacity=".22" /><circle cx="10%" cy="88%" r="62" opacity=".18" /><circle cx="60%" cy="95%" r="30" opacity=".2" /></g>);
    case "zigzag": return (<g {...common} strokeLinecap="round" strokeLinejoin="round"><polyline points="0,70 40,40 80,70 120,40 160,70 200,40 240,70 280,40 320,70 360,40 400,70" transform="translate(0 40)" /><polyline points="0,70 40,40 80,70 120,40 160,70 200,40 240,70 280,40 320,70 360,40 400,70" transform="translate(0 84)" opacity=".5" /></g>);
  }
}

export function GameArt({ game, className, ratio = "16/10", compact = false, rounded = "rounded-[22px]" }: { game: GameMeta; className?: string; ratio?: string; compact?: boolean; rounded?: string }) {
  const c = ACCENTS[game.color];
  const art = useContent().art[game.id]; // admin-uploaded image replaces the emoji artwork
  if (art) {
    return (
      <div className={cn("relative isolate w-full overflow-hidden bg-soft ring-1 ring-black/5", rounded, className)} style={{ aspectRatio: ratio }} role="img" aria-label={`${game.title} artwork`}>
        <img src={art} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
      </div>
    );
  }
  return (
    <div
      className={cn("relative isolate w-full overflow-hidden", rounded, className)}
      style={{ aspectRatio: ratio, background: `linear-gradient(150deg, ${c.tint} 0%, #fff 130%)` }}
      role="img"
      aria-label={`${game.title} artwork`}
    >
      <svg className="absolute inset-0 h-full w-full" aria-hidden>
        <Motif m={game.motif} c={c.solid} />
      </svg>
      <div className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-2xl" style={{ background: c.solid, opacity: 0.35 }} aria-hidden />
      <span
        className="emoji absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-3"
        style={{ fontSize: compact ? "clamp(40px,9vw,56px)" : "clamp(64px,14vw,110px)", filter: `drop-shadow(0 14px 14px ${c.solid}66)` }}
      >
        {game.emoji}
      </span>
      {game.extras.map((e, i) => (
        <span
          key={i}
          className={cn("emoji absolute grid place-items-center rounded-2xl bg-white/80 shadow-card backdrop-blur-md", compact && "hidden sm:grid")}
          style={{
            width: compact ? 28 : "clamp(30px,6vw,46px)", height: compact ? 28 : "clamp(30px,6vw,46px)", fontSize: compact ? 16 : "clamp(16px,3.2vw,24px)",
            ...[{ left: "9%", top: "14%", transform: "rotate(-10deg)" }, { right: "9%", bottom: "14%", transform: "rotate(9deg)" }, { right: "14%", top: "12%", transform: "rotate(6deg)" }][i],
          }}
        >
          {e}
        </span>
      ))}
    </div>
  );
}
