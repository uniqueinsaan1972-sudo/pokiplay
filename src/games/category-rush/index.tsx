"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { inputCls } from "@/components/cards/ui";
import { TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { pick } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const CATS: [string, string][] = [["Foods", "🍕"], ["Animals", "🦁"], ["Countries", "🌍"], ["Things in a kitchen", "🍳"], ["Jobs", "👩‍🚀"], ["Sports", "⚽"], ["Things that are cold", "🧊"], ["Clothing", "🧢"], ["Things at the beach", "🏖️"], ["Boy or girl names", "🧑"]];
const LETTERS = "ABCDEFGHIJKLMNOPRSTW".split("");

export default function CategoryRush({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [[cat, emoji]] = useState(() => [pick(CATS)]);
  const [letter] = useState(() => pick(LETTERS));
  const [started, setStarted] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const pts = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (started) input.current?.focus(); }, [started]);

  const end = () => { if (done) return; ctx.award(ctx.player.id, pts.current); setDone(true); };
  const left = useCountdown(ctx, 30, started && !done, end);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const w = val.trim().toLowerCase();
    if (w.length < 2) return;
    if (!/^[a-z' -]+$/.test(w)) return setErr("Letters only.");
    if (w[0] !== letter.toLowerCase()) { sfx.bad(); return setErr(`Must start with ${letter}.`); }
    if (words.includes(w)) { sfx.bad(); return setErr("Already used!"); }
    setErr(""); setWords([w, ...words]); setVal(""); pts.current += 5 + (w.length >= 6 ? 2 : 0); sfx.good();
  };

  if (done) return <TurnDone points={pts.current} sub={`${words.length} word${words.length === 1 ? "" : "s"} for “${cat}” with ${letter}`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🏷️" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-[32px] p-5" style={{ background: c.tint }}>
        <div className="grid h-24 w-24 shrink-0 place-items-center rounded-[28px] bg-white font-heading text-[64px] font-extrabold shadow-card" style={{ color: c.deep }}>{letter}</div>
        <div><p className="text-[13px] font-extrabold tracking-widest text-ink2">CATEGORY</p><h2 className="text-[26px] font-extrabold leading-tight"><span className="emoji">{emoji}</span> {cat}</h2><p className="text-[14px] text-ink2">Words starting with <b className="text-ink">{letter}</b></p></div>
      </div>
      {!started ? <Button size="lg" full onClick={() => setStarted(true)} style={{ background: c.solid, color: c.ink }}>Start the 30 seconds</Button> : (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden><motion.div className="h-full" style={{ background: left <= 8 ? "#FF6B72" : c.solid }} animate={{ width: `${(left / 30) * 100}%` }} transition={{ ease: "linear", duration: 1 }} /></div>
          <form onSubmit={add} className="flex gap-2"><input ref={input} className={`${inputCls} text-[20px]`} value={val} onChange={(e) => { setVal(e.target.value); setErr(""); }} placeholder={`${letter}…`} aria-label="Type a word" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} /><Button type="submit" size="lg">Add</Button></form>
          {err && <p role="alert" className="text-center text-[14px] font-bold text-[#D6343C]">{err}</p>}
          <div className="flex items-center justify-between px-1"><span className="font-extrabold">{words.length} word{words.length === 1 ? "" : "s"}</span><span className="font-mono font-bold">{pts.current} pts</span></div>
          <ul className="flex flex-wrap gap-2"><AnimatePresence initial={false}>{words.map((w) => <motion.li key={w} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full bg-white px-4 py-2 text-[15px] font-extrabold shadow-card">{w}</motion.li>)}</AnimatePresence></ul>
          <Button variant="ghost" full onClick={end}>Finish early</Button>
        </>
      )}
    </div>
  );
}
