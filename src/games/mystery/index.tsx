"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { inputCls } from "@/components/cards/ui";
import { Prompt, TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { cn, pick } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const MYSTERIES: { a: string[]; hints: [string, string, string]; emoji: string }[] = [
  { a: ["clock", "a clock", "watch"], emoji: "⏰", hints: ["I have hands but can't clap.", "I tick, but I'm not a bomb.", "You check me to know when to wake up."] },
  { a: ["shadow", "a shadow"], emoji: "👤", hints: ["I follow you everywhere.", "I disappear in the dark.", "I'm longest at sunset."] },
  { a: ["echo", "an echo"], emoji: "🏔️", hints: ["I speak without a mouth.", "I only ever repeat you.", "Find me in canyons and caves."] },
  { a: ["egg", "an egg"], emoji: "🥚", hints: ["I have no doors, yet treasure hides inside.", "Crack me for breakfast.", "A chicken starts life in me."] },
  { a: ["piano", "a piano"], emoji: "🎹", hints: ["I have keys but open no locks.", "I have 88 of them.", "I'm black and white and played all over."] },
  { a: ["map", "a map"], emoji: "🗺️", hints: ["I have cities but no houses.", "I have rivers but no water.", "Follow me to find treasure."] },
  { a: ["candle", "a candle"], emoji: "🕯️", hints: ["I get shorter as I'm used.", "Birthday cakes love me.", "Make a wish, then blow me out."] },
  { a: ["sponge", "a sponge"], emoji: "🧽", hints: ["I'm full of holes but I hold water.", "I'm yellow in the cartoons.", "I live by the kitchen sink."] },
  { a: ["mirror", "a mirror"], emoji: "🪞", hints: ["I show your face but never speak.", "Break me and get bad luck.", "Look into me every morning."] },
  { a: ["umbrella", "an umbrella"], emoji: "☂️", hints: ["I go up when the rain comes down.", "I protect you but I'm often forgotten.", "Open me when it pours."] },
];
const PTS = [10, 7, 4, 2];

export default function Mystery({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [m] = useState(() => pick(MYSTERIES));
  const [hint, setHint] = useState(0);
  const [val, setVal] = useState("");
  const [bad, setBad] = useState(false);
  const [res, setRes] = useState<{ pts: number; msg: string } | null>(null);
  const done = useRef(false);

  const finish = (pts: number, msg: string) => { if (done.current) return; done.current = true; ctx.award(ctx.player.id, pts); setRes({ pts, msg }); pts ? sfx.good() : sfx.bad(); };
  useCountdown(ctx, 40, !res, () => finish(0, `Time's up! It was “${m.a[0]}”.`));

  const guess = (e: React.FormEvent) => {
    e.preventDefault();
    const g = val.trim().toLowerCase().replace(/^(a|an|the) /, "");
    if (!g) return;
    if (m.a.some((x) => x.replace(/^(a|an|the) /, "") === g)) finish(PTS[hint], `Solved with ${hint + 1} clue${hint ? "s" : ""}!`);
    else { setBad(true); sfx.bad(); setTimeout(() => setBad(false), 450); setVal(""); }
  };

  if (res) return <TurnDone points={res.pts} sub={res.msg} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji={m.emoji} title={res.pts ? "Mystery solved!" : "Unsolved"} />;
  return (
    <div className="space-y-4">
      <Prompt tint={c.tint}>
        <span className="emoji text-[52px]">🔮</span>
        <p className="mt-1 text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>WHAT AM I? · WORTH {PTS[hint]} PTS</p>
        <ul className="mt-3 space-y-2 text-left">
          <AnimatePresence initial={false}>
            {m.hints.slice(0, hint + 1).map((h, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -20, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} className="flex gap-3 rounded-2xl bg-white/80 p-3.5 text-[17px] font-bold shadow-card"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-[13px]" style={{ background: c.solid, color: c.ink }}>{i + 1}</span>{h}</motion.li>))}
          </AnimatePresence>
        </ul>
      </Prompt>
      <form onSubmit={guess} className="space-y-2.5">
        <input className={cn(inputCls, "text-center text-[20px]", bad && "animate-shake ring-2 ring-coral")} value={val} onChange={(e) => setVal(e.target.value)} placeholder="Type your guess…" aria-label="Your guess" autoComplete="off" autoCapitalize="none" />
        <Button type="submit" size="lg" full style={{ background: c.solid, color: c.ink }}>Guess</Button>
      </form>
      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="soft" disabled={hint >= 2} icon={<Lightbulb className="h-4 w-4" />} onClick={() => { setHint(hint + 1); sfx.pop(); }}>{hint >= 2 ? "No more clues" : "Next clue"}</Button>
        <Button variant="ghost" onClick={() => finish(0, `It was “${m.a[0]}”.`)}>Give up</Button>
      </div>
    </div>
  );
}
