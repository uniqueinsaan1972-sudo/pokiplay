"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { inputCls } from "@/components/cards/ui";
import { TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { pick } from "@/lib/utils";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";


export default function WordChain({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const content = useContent();
  const SEC = content.rules.chainSeconds;
  const mem = ctx.memory as { chain?: string[] };
  if (!mem.chain) mem.chain = [pick(content.starters)];
  const chain = mem.chain;
  const last = chain[chain.length - 1];
  const need = last[last.length - 1];
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [res, setRes] = useState<{ pts: number; msg: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);

  const lose = (msg: string) => { ctx.award(ctx.player.id, 0, msg); setRes({ pts: 0, msg }); sfx.bad(); };
  const left = useCountdown(ctx, SEC, !res && !checking, () => lose("Time ran out"));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = val.trim().toLowerCase();
    if (!/^[a-z]+$/.test(w)) return setErr("Letters only, no spaces.");
    if (w.length < 3) return setErr("At least 3 letters.");
    if (w[0] !== need) return setErr(`Must start with “${need.toUpperCase()}”.`);
    if (chain.includes(w)) return setErr("That word was already used!");
    setErr(""); setChecking(true);
    try { // optional dictionary check; if the service is unreachable we accept the word
      const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${w}`, { signal: AbortSignal.timeout(2500) });
      if (r.status === 404) { setChecking(false); return setErr("Hmm, that doesn't look like a real word."); }
    } catch { /* offline: accept */ }
    setChecking(false);
    chain.push(w);
    const pts = w.length;
    ctx.award(ctx.player.id, pts, w); setRes({ pts, msg: `“${w}” — chain length ${chain.length}` }); sfx.good();
  };

  if (res) return <TurnDone points={res.pts} sub={res.msg} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🔗" title={res.pts ? "Chain extended!" : "Chain broken"} />;

  return (
    <div className="space-y-4">
      <div className="rounded-[32px] bg-white p-5 shadow-card">
        <p className="mb-3 text-[13px] font-extrabold tracking-widest text-ink2">THE CHAIN · {chain.length} WORD{chain.length > 1 ? "S" : ""}</p>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {chain.slice(-4).map((w, i, a) => (
            <motion.span key={w} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="shrink-0 rounded-2xl px-4 py-2.5 text-[18px] font-extrabold" style={{ background: i === a.length - 1 ? c.solid : c.tint, color: "#17191D" }}>
              {w.slice(0, -1)}<span className="underline decoration-[3px]">{w.slice(-1)}</span>
            </motion.span>))}
        </div>
        <p className="mt-5 text-center text-[16px] text-ink2">Next word must start with</p>
        <div className="mx-auto mt-1 grid h-24 w-24 place-items-center rounded-[28px] font-heading text-[64px] font-extrabold uppercase" style={{ background: c.tint, color: c.deep }}>{need}</div>
      </div>
      <form onSubmit={submit} className="space-y-2.5">
        <input ref={input} className={`${inputCls} text-center text-[22px] uppercase tracking-wider`} value={val} onChange={(e) => { setVal(e.target.value); setErr(""); }} placeholder={`${need.toUpperCase()}…`} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="Your word" maxLength={24} disabled={checking} />
        <AnimatePresence>{err && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="text-center text-[14px] font-bold text-[#D6343C]">{err}</motion.p>}</AnimatePresence>
        <Button type="submit" size="lg" full loading={checking} style={{ background: c.solid, color: c.ink }}>Add word</Button>
      </form>
      <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden><motion.div className="h-full" style={{ background: left <= 5 ? "#FF6B72" : c.solid }} animate={{ width: `${(left / SEC) * 100}%` }} transition={{ ease: "linear", duration: 1 }} /></div>
    </div>
  );
}
