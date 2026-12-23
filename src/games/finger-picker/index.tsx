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
const HOLD_MS = 1500; // fingers must stay put this long, then one is picked

/** Everyone puts a finger on the same screen. Each finger gets a random colour = one player. After 1.5 s of holding, one finger is picked for the dare. */
export default function FingerPicker({ ctx }: { ctx: GameCtx; game: GameMeta }) {
  const area = useRef<HTMLDivElement>(null);
  const [fingers, setFingers] = useState<Record<number, F>>({});
  const [phase, setPhase] = useState<"wait" | "picked" | "dare" | "done">("wait");
  const [chosen, setChosen] = useState<number | null>(null);
  const content = useContent();
  const [dare] = useState(() => pick(content.dares));
  const [pts, setPts] = useState(0);

  // each player's colour (set up before the game; fall back to the palette order)
  const people = useMemo(() => ctx.players.map((p, i) => ({ p, tint: p.tint ?? FINGER_COLORS[i % FINGER_COLORS.length].hex })), [ctx.players]);
  const byTint = (t: string) => people.find((x) => x.tint === t)?.p ?? people[0].p;
  const ids = Object.keys(fingers).map(Number);
  const n = ids.length;
  const live = phase === "wait";
  const sig = ids.join(",");
  const [owner, setOwner] = useState(ctx.players[0]);

  const rel = (e: React.PointerEvent) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const freeTint = (f: Record<number, F>) => { const used = new Set(Object.values(f).map((x) => x.tint)); const free = people.filter((x) => !used.has(x.tint)); return free.length ? pick(free).tint : null; };
  const down = (e: React.PointerEvent) => {
    if (!live || fingers[e.pointerId]) return;
    setFingers((f) => { const tint = freeTint(f); if (!tint) return f; sfx.pop(); return { ...f, [e.pointerId]: { ...rel(e), tint } }; });
  };
  const move = (e: React.PointerEvent) => { if (live && fingers[e.pointerId]) setFingers((f) => ({ ...f, [e.pointerId]: { ...f[e.pointerId], ...rel(e) } })); };
  const up = (e: React.PointerEvent) => { if (!live) return; setFingers((f) => { const { [e.pointerId]: _, ...rest } = f; void _; return rest; }); };

  // 2+ fingers held still for 1.5 s -> pick one. Any change (finger added or lifted) restarts the wait.
  useEffect(() => {
    if (!live || n < 2 || ctx.paused) return;
    const t = setTimeout(() => {
      const id = pick(ids); setChosen(id); setOwner(byTint(fingers[id].tint)); setPhase("picked"); sfx.win();
    }, HOLD_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, sig, ctx.paused]);
  useEffect(() => { if (phase === "picked") { const t = setTimeout(() => setPhase("dare"), 1600); return () => clearTimeout(t); } }, [phase]);

  const virtualId = useRef(100000);
  const addTestFinger = () => { const r = area.current!.getBoundingClientRect(); setFingers((f) => { const tint = freeTint(f); return tint ? { ...f, [virtualId.current++]: { x: 70 + Math.random() * (r.width - 140), y: 90 + Math.random() * (r.height - 180), tint } } : f; }); };

  if (phase === "done") return <TurnDone points={pts} title={pts ? "Dare completed!" : "Dare skipped"} onNext={ctx.finishTurn} last emoji="😈" />;

  if (phase === "dare")
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid place-items-center rounded-[32px] bg-white p-7 text-center shadow-card">
        <Avatar avatar={owner.avatar} size={88} ring /><p className="mt-3 text-[14px] font-bold text-ink2">{owner.name}, your dare:</p>
        <h2 className="mt-2 text-[26px] font-extrabold leading-snug">{dare}</h2>
        <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
          <Button variant="soft" size="lg" onClick={() => { setPts(0); ctx.award(owner.id, 0, "Skipped"); setPhase("done"); }}>Skip</Button>
          <Button size="lg" onClick={() => { setPts(10); ctx.award(owner.id, 10, "Dare done"); sfx.good(); setPhase("done"); }}>Done +10</Button>
        </div>
      </motion.div>
    );

  return (
    <div>
      <div ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
        className="relative h-[66dvh] min-h-[420px] touch-none select-none overflow-hidden rounded-[32px] bg-ink shadow-card" role="application" aria-label="Touch area. Everyone puts one finger on the screen.">
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(#fff 1.5px, transparent 1.5px)", backgroundSize: "24px 24px" }} />
        {n === 0 && live && <div className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center text-white"><div><span className="emoji animate-floaty text-[64px]">👆</span><p className="mt-2 text-[22px] font-extrabold">Everyone, one finger here</p><p className="mt-1 text-white/70">Hold still. One finger gets picked.</p></div></div>}
        {n === 1 && live && <p className="pointer-events-none absolute inset-x-0 top-5 text-center text-[15px] font-bold text-white/80">Waiting for more fingers…</p>}
        {n >= 2 && live && !ctx.paused && (
          <div className="pointer-events-none absolute inset-x-6 top-5">
            <p className="text-center text-[15px] font-extrabold text-white">Hold still…</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><motion.div key={sig} className="h-full rounded-full bg-white" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: HOLD_MS / 1000, ease: "linear" }} /></div>
          </div>
        )}
        {phase === "picked" && <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="pointer-events-none absolute inset-x-0 top-6 text-center text-[26px] font-extrabold text-white">🎯 {owner.name} is picked!</motion.p>}
        {ids.map((id) => {
          const f = fingers[id]; const win = chosen === id; const lose = chosen !== null && !win;
          return (
            <motion.div key={id} initial={{ scale: 0 }} animate={{ scale: win ? 1.7 : lose ? 0.5 : 1, opacity: lose ? 0.12 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: f.x, top: f.y }}>
              <span className="block h-24 w-24 rounded-full" style={{ background: f.tint, boxShadow: `0 0 0 8px ${f.tint}55, 0 0 40px 6px ${f.tint}aa` }} />
              <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/55 px-2.5 py-0.5 text-[12px] font-extrabold text-white">{byTint(f.tint).name}</span>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {people.map(({ p, tint }) => <span key={p.id} className="flex items-center gap-1.5 rounded-full bg-white py-1 pl-2 pr-3 text-[12.5px] font-extrabold shadow-card"><span className="h-3.5 w-3.5 rounded-full" style={{ background: tint }} />{p.name}</span>)}
      </div>
      <div className="mt-2 flex items-center justify-between text-[13px] font-semibold text-ink2"><span>{n} of {people.length} fingers down</span><span className="flex gap-2"><button onClick={addTestFinger} className="rounded-full bg-white px-3 py-1.5 font-extrabold text-ink shadow-card active:scale-95">+ Test finger</button><button onClick={() => setFingers({})} className="rounded-full bg-white px-3 py-1.5 font-extrabold text-ink shadow-card active:scale-95">Clear</button></span></div>
    </div>
  );
}
