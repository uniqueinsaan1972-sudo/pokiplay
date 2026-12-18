"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { Avatar } from "@/components/cards/Avatar";
import { TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { pick } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const DARES = [
  "Do your best impression of a chicken for 10 seconds.", "Speak in a robot voice until your next turn.", "Show the last photo in your gallery (or invent a story about it).",
  "Sing the chorus of any song, off-key on purpose.", "Do 10 jumping jacks while saying the alphabet.", "Let the group pick an emoji — act it out.",
  "Compliment every player in a different accent.", "Talk without closing your mouth for 15 seconds.", "Balance something on your head for 20 seconds.",
  "Tell a two-sentence horror story about a sandwich.", "Dance like nobody's watching (everyone is watching).", "Make up a 10-second rap about the person on your left.",
  "Walk like a penguin to the other side of the room.", "Say a tongue twister three times fast.", "Pretend to be a news anchor reporting on your own snack.",
];

type F = { x: number; y: number };

export default function FingerPicker({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const area = useRef<HTMLDivElement>(null);
  const [fingers, setFingers] = useState<Record<number, F>>({});
  const [phase, setPhase] = useState<"wait" | "count" | "picked" | "dare" | "done">("wait");
  const [count, setCount] = useState(3);
  const [chosen, setChosen] = useState<number | null>(null);
  const [owner, setOwner] = useState(ctx.players[0]);
  const [dare] = useState(() => pick(DARES));
  const [pts, setPts] = useState(0);
  const ids = Object.keys(fingers).map(Number);
  const n = ids.length;

  const rel = (e: React.PointerEvent) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent) => { if (phase !== "wait" && phase !== "count") return; sfx.pop(); setFingers((f) => ({ ...f, [e.pointerId]: rel(e) })); };
  const move = (e: React.PointerEvent) => { if ((phase === "wait" || phase === "count") && fingers[e.pointerId]) setFingers((f) => ({ ...f, [e.pointerId]: rel(e) })); };
  const up = (e: React.PointerEvent) => { if (phase !== "wait" && phase !== "count") return; setFingers((f) => { const { [e.pointerId]: _, ...rest } = f; void _; return rest; }); };

  useEffect(() => { if (phase === "count" && n < 2) { setPhase("wait"); setCount(3); } }, [n, phase]);
  useEffect(() => {
    if (phase !== "wait" || n < 2 || ctx.paused) return;
    const t = setTimeout(() => { setPhase("count"); setCount(3); }, 1000);
    return () => clearTimeout(t);
  }, [phase, n, ctx.paused]);
  useEffect(() => {
    if (phase !== "count" || ctx.paused) return;
    if (count === 0) {
      const pickId = pick(ids);
      setChosen(pickId); setOwner(ctx.players[ids.indexOf(pickId) % ctx.players.length]); setPhase("picked"); sfx.win();
      return;
    }
    sfx.tick();
    const t = setTimeout(() => setCount((x) => x - 1), 850);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, count, ctx.paused]);
  useEffect(() => { if (phase === "picked") { const t = setTimeout(() => setPhase("dare"), 1400); return () => clearTimeout(t); } }, [phase]);

  const addTestFinger = () => { const r = area.current!.getBoundingClientRect(); setFingers((f) => ({ ...f, [1000 + Object.keys(f).length]: { x: 60 + Math.random() * (r.width - 120), y: 60 + Math.random() * (r.height - 120) } })); };

  if (phase === "done") return <TurnDone points={pts} title={pts ? "Dare completed!" : "Dare skipped"} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="😈" />;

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
        className="relative h-[56dvh] min-h-[360px] touch-none select-none overflow-hidden rounded-[32px] bg-white shadow-card" role="application" aria-label="Touch area. Place one finger each.">
        <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: `radial-gradient(${c.solid}33 1.5px, transparent 1.5px)`, backgroundSize: "22px 22px" }} />
        {n === 0 && phase === "wait" && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><span className="emoji animate-floaty text-[64px]">👆</span><p className="mt-2 text-[20px] font-extrabold">Everyone, one finger here</p><p className="text-ink2">Hold down until the countdown starts</p></div></div>}
        {phase === "count" && <div className="pointer-events-none absolute inset-0 grid place-items-center"><AnimatePresence mode="popLayout"><motion.span key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} exit={{ scale: 0.5, opacity: 0 }} className="font-mono text-[140px] font-bold" style={{ color: c.deep }}>{count || "!"}</motion.span></AnimatePresence></div>}
        {ids.map((id, i) => {
          const f = fingers[id]; const win = chosen === id; const lose = chosen !== null && !win;
          return <motion.span key={id} initial={{ scale: 0 }} animate={{ scale: win ? 1.8 : lose ? 0.5 : 1, opacity: lose ? 0.15 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="pointer-events-none absolute grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-heading text-[22px] font-extrabold shadow-lift"
            style={{ left: f.x, top: f.y, background: [c.solid, "#FF6B72", "#9875FF", "#FF9C43", "#4388FF", "#B9F500"][i % 6], color: "#17191D" }}>{(i % ctx.players.length) + 1}</motion.span>;
        })}
      </div>
      <div className="mt-3 flex items-center justify-between text-[14px] font-semibold text-ink2"><span>{n} finger{n === 1 ? "" : "s"} down</span><button onClick={addTestFinger} className="rounded-full bg-white px-3.5 py-2 font-extrabold text-ink shadow-card active:scale-95">+ Add test finger</button></div>
      <p className="mt-1 text-[12.5px] text-ink2">Fingers map to players in order: {ctx.players.map((p, i) => `${i + 1}=${p.name}`).join(", ")}</p>
    </div>
  );
}
