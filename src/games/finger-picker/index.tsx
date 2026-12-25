"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { Avatar } from "@/components/cards/Avatar";
import { TurnDone } from "@/games/shared";
import { FINGER_COLORS } from "@/config/finger-colors";
import { sfx } from "@/lib/sound";
import { pick } from "@/lib/utils";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

type F = { x: number; y: number; tint: string };
const HOLD_MS = 3000; // keep every finger down this long, then ONE finger is picked for the dare
const RING = 2 * Math.PI * 50;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported (iPhone Safari) */ } };

/**
 * FINGER PICKER — everyone puts one finger on the big touch area (each finger gets a player's colour).
 * With 2+ fingers down and nobody moving them off, a 3-second ring fills; then one finger is picked for the dare.
 * Adding or lifting a finger restarts the 3 seconds, so nobody gets surprised.
 */
export default function FingerPicker({ ctx }: { ctx: GameCtx; game: GameMeta }) {
  const area = useRef<HTMLDivElement>(null);
  const [fingers, setFingers] = useState<Record<number, F>>({});
  const fingersRef = useRef(fingers); fingersRef.current = fingers;
  const [phase, setPhase] = useState<"wait" | "picked" | "dare" | "done">("wait");
  const [chosen, setChosen] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const content = useContent();
  const [dare] = useState(() => pick(content.dares));
  const [pts, setPts] = useState(0);

  const people = useMemo(() => ctx.players.map((p, i) => ({ p, tint: p.tint ?? FINGER_COLORS[i % FINGER_COLORS.length].hex })), [ctx.players]);
  const byTint = (t: string) => people.find((x) => x.tint === t)?.p ?? people[0].p;
  const ids = Object.keys(fingers).map(Number);
  const n = ids.length;
  const live = phase === "wait";
  const sig = ids.join(",");
  const [owner, setOwner] = useState(ctx.players[0]);
  const flood = chosen !== null ? fingers[chosen] : undefined;

  const rel = (e: React.PointerEvent) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const freeTint = (f: Record<number, F>) => { const used = new Set(Object.values(f).map((x) => x.tint)); const free = people.filter((x) => !used.has(x.tint)); return free.length ? pick(free).tint : null; };
  const down = (e: React.PointerEvent) => {
    if (!live || fingers[e.pointerId]) return;
    setFingers((f) => { const tint = freeTint(f); if (!tint) return f; sfx.pop(); buzz(10); return { ...f, [e.pointerId]: { ...rel(e), tint } }; });
  };
  const move = (e: React.PointerEvent) => { if (live && fingers[e.pointerId]) setFingers((f) => ({ ...f, [e.pointerId]: { ...f[e.pointerId], ...rel(e) } })); };
  const up = (e: React.PointerEvent) => { if (!live) return; setFingers((f) => { const { [e.pointerId]: _, ...rest } = f; void _; return rest; }); };

  // 2+ fingers held for 3 s -> pick one. Any change (finger added or lifted) restarts the count.
  useEffect(() => {
    if (!live || n < 2 || ctx.paused) { setProgress(0); return; }
    const t0 = performance.now();
    let lastSec = 0;
    setProgress(0);
    const iv = window.setInterval(() => {
      const el = performance.now() - t0, p = Math.min(1, el / HOLD_MS);
      setProgress(p);
      const sec = Math.floor(el / 1000);
      if (sec > lastSec && sec < 3) { lastSec = sec; sfx.tick(); buzz(18); }
      if (p >= 1) {
        window.clearInterval(iv);
        const cur = fingersRef.current, list = Object.keys(cur).map(Number);
        if (list.length < 2) return;
        const id = pick(list);
        setChosen(id); setOwner(byTint(cur[id].tint)); setPhase("picked"); sfx.win(); buzz([40, 40, 90]);
      }
    }, 50);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, sig, ctx.paused]);
  useEffect(() => { if (phase === "picked") { const t = setTimeout(() => setPhase("dare"), 2000); return () => clearTimeout(t); } }, [phase]);

  const virtualId = useRef(100000);
  const addTestFinger = () => { const r = area.current!.getBoundingClientRect(); setFingers((f) => { const tint = freeTint(f); return tint ? { ...f, [virtualId.current++]: { x: 70 + Math.random() * (r.width - 140), y: 110 + Math.random() * (r.height - 220), tint } } : f; }); };

  if (phase === "done") return <TurnDone points={pts} title={pts ? "Dare completed!" : "Dare skipped"} onNext={ctx.finishTurn} last emoji="😈" />;

  if (phase === "dare") {
    const tint = people.find((x) => x.p.id === owner.id)?.tint ?? "#FF4D5E";
    return (
      <motion.div initial={{ y: 30, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="overflow-hidden rounded-[32px] bg-white shadow-[0_24px_60px_-24px_rgba(23,25,29,.45)] ring-1 ring-line/70">
        <div className="relative grid place-items-center px-6 pb-10 pt-8 text-center text-white" style={{ background: `linear-gradient(160deg, ${tint} 0%, #17191D 140%)` }}>
          <div className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(#fff 1.4px, transparent 1.4px)", backgroundSize: "22px 22px" }} />
          <div className="relative"><Avatar avatar={owner.avatar} size={92} ring /></div>
          <p className="relative mt-3 text-[13px] font-extrabold tracking-[0.2em] text-white/80">YOUR DARE</p>
          <h3 className="relative text-[26px] font-extrabold">{owner.name}</h3>
        </div>
        <div className="-mt-5 rounded-t-[28px] bg-white px-6 pb-6 pt-7 text-center">
          <span className="emoji text-[34px]" aria-hidden>😈</span>
          <h2 className="mt-1 text-[26px] font-extrabold leading-snug">{dare}</h2>
          <div className="mt-7 grid grid-cols-2 gap-2.5">
            <Button variant="soft" size="lg" onClick={() => { setPts(0); ctx.award(owner.id, 0, "Skipped"); setPhase("done"); }}>Skip</Button>
            <Button size="lg" onClick={() => { setPts(10); ctx.award(owner.id, 10, "Dare done"); sfx.good(); setPhase("done"); }}>Done +10</Button>
          </div>
        </div>
      </motion.div>
    );
  }

  const secLeft = Math.max(1, Math.ceil((1 - progress) * (HOLD_MS / 1000)));
  return (
    <div>
      <div ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
        className="relative -mx-2 h-[calc(100dvh-228px)] min-h-[430px] touch-none select-none overflow-hidden rounded-[30px] shadow-[0_24px_60px_-26px_rgba(30,20,90,.7)] ring-1 ring-white/10 [-webkit-touch-callout:none]"
        style={{ background: "radial-gradient(120% 90% at 50% 0%, #3B2F8F 0%, #1B1E4F 45%, #10122F 100%)" }} role="application" aria-label="Touch area. Everyone puts one finger on the screen and holds for three seconds.">
        <div className="pointer-events-none absolute inset-0 opacity-[0.22]" style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "26px 26px" }} />
        {/* slow idle ripples */}
        {live && n === 0 && [0, 1, 2].map((i) => <span key={i} className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-white/25" style={{ animationDuration: "3.2s", animationDelay: `${i * 1.05}s` }} />)}

        {n === 0 && live && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center px-8 text-center text-white">
            <div><span className="emoji animate-floaty text-[72px]" aria-hidden>👆</span><p className="mt-3 text-[26px] font-extrabold leading-tight">Everyone, one finger here</p><p className="mx-auto mt-1.5 max-w-[16rem] text-[15px] text-white/70">Hold still for 3 seconds. One finger gets the dare.</p></div>
          </div>
        )}
        {n === 1 && live && <p className="pointer-events-none absolute inset-x-0 top-6 text-center text-[16px] font-extrabold text-white/85">Waiting for more fingers…</p>}
        {n >= 2 && live && !ctx.paused && (
          <div className="pointer-events-none absolute inset-x-0 top-5 text-center text-white">
            <motion.p key={secLeft} initial={{ scale: 1.5, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="font-mono text-[76px] font-bold leading-none tabular-nums drop-shadow-[0_6px_16px_rgba(0,0,0,.35)]">{secLeft}</motion.p>
            <p className="mt-1 text-[14px] font-extrabold tracking-[0.18em] text-white/75">HOLD STILL</p>
          </div>
        )}
        {ctx.paused && <p className="pointer-events-none absolute inset-x-0 top-6 text-center text-[16px] font-extrabold text-white/80">Paused</p>}

        {/* colour flood from the picked finger */}
        {phase === "picked" && flood && <motion.div className="pointer-events-none absolute inset-0 z-10" style={{ background: `radial-gradient(circle at ${flood.x}px ${flood.y}px, ${flood.tint} 0%, ${flood.tint}EE 60%, ${flood.tint}CC 100%)` }} initial={{ clipPath: `circle(0px at ${flood.x}px ${flood.y}px)` }} animate={{ clipPath: `circle(160% at ${flood.x}px ${flood.y}px)` }} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }} />}
        {phase === "picked" && <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 16 }} className="pointer-events-none absolute inset-x-0 top-[18%] z-20 text-center text-white drop-shadow-[0_4px_14px_rgba(0,0,0,.35)]"><p className="text-[15px] font-extrabold tracking-[0.2em] text-white/85">PICKED</p><p className="mt-1 px-4 text-[38px] font-extrabold leading-tight">🎯 {owner.name}</p></motion.div>}

        {ids.map((id) => {
          const f = fingers[id]; const win = chosen === id; const lose = chosen !== null && !win;
          return (
            <motion.div key={id} initial={{ scale: 0, opacity: 0 }} animate={{ scale: win ? 1.5 : lose ? 0.4 : 1, opacity: lose ? 0 : 1 }} transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 ${win ? "z-20" : ""}`} style={{ left: f.x, top: f.y }}>
              <span className="absolute left-1/2 top-1/2 h-[86px] w-[86px] -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full" style={{ background: f.tint, opacity: 0.32, animationDuration: "1.8s" }} />
              <svg width="112" height="112" viewBox="0 0 112 112" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden>
                <circle cx="56" cy="56" r="50" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="5" />
                <circle cx="56" cy="56" r="50" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - (n >= 2 ? progress : 0))} transform="rotate(-90 56 56)" style={{ transition: "stroke-dashoffset 60ms linear" }} />
              </svg>
              <span className="relative block h-[78px] w-[78px] rounded-full" style={{ background: `radial-gradient(circle at 32% 26%, #ffffffcc 0%, ${f.tint} 36%, ${f.tint}DD 70%, #00000030 130%)`, boxShadow: `0 0 0 6px ${f.tint}33, 0 12px 34px ${f.tint}aa, inset 0 -8px 14px rgba(0,0,0,.2), inset 0 3px 6px rgba(255,255,255,.55)` }} />
              <span className="absolute left-1/2 top-full mt-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1 text-[13px] font-extrabold text-white backdrop-blur-sm">{byTint(f.tint).name}</span>
            </motion.div>
          );
        })}
      </div>

      <div className="no-scrollbar -mx-2 mt-3 flex items-center gap-2 overflow-x-auto px-2 pb-1">
        {people.map(({ p, tint }) => <span key={p.id} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white py-1 pl-2 pr-3 text-[12.5px] font-extrabold shadow-card"><span className="h-3.5 w-3.5 rounded-full" style={{ background: tint }} />{p.name}</span>)}
      </div>
      <div className="mt-2 flex items-center justify-between text-[13px] font-semibold text-ink2">
        <span>{n} of {people.length} fingers down</span>
        <span className="flex gap-2"><button onClick={addTestFinger} className="rounded-full bg-white px-3 py-1.5 font-extrabold text-ink shadow-card active:scale-95">+ Test finger</button><button onClick={() => setFingers({})} className="rounded-full bg-white px-3 py-1.5 font-extrabold text-ink shadow-card active:scale-95">Clear</button></span>
      </div>
    </div>
  );
}
