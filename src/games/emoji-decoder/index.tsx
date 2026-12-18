"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { OptionBtn, Prompt, TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { shuffle } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const PUZZLES: [string, string][] = [
  ["🌧️🐱🐶", "Raining cats and dogs"], ["🧊🍦", "Ice cream"], ["☀️🌻", "Sunflower"], ["🐝🏠", "Beehive"], ["🔥🐶", "Hot dog"],
  ["🌙🚶", "Moonwalk"], ["🍯🌙", "Honeymoon"], ["🕷️🕸️", "Spider web"], ["🏖️🏰", "Sandcastle"], ["🐟🍟", "Fish and chips"],
  ["🎂🎈🎁", "Birthday party"], ["⭐🐟", "Starfish"], ["🌈🦄", "Rainbow unicorn"], ["🛌🐑", "Counting sheep"], ["❄️⛄", "Snowman"],
  ["🎤🌟", "Pop star"], ["🧊🧊⛸️", "Ice skating"], ["🍕⏰", "Pizza time"], ["🚀🌕", "To the moon"], ["🍎🥧", "Apple pie"],
];
const N = 5;

export default function EmojiDecoder({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [qs] = useState(() => shuffle(PUZZLES).slice(0, N));
  const [i, setI] = useState(0);
  const [opts, setOpts] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [right, setRight] = useState(0);
  const sc = useRef(0);
  const finish = () => { if (done) return; ctx.award(ctx.player.id, sc.current); setScore(sc.current); setDone(true); };
  const left = useCountdown(ctx, 40, !done, finish);

  useEffect(() => { if (i < N) { setOpts(shuffle([qs[i][1], ...shuffle(PUZZLES.filter((p) => p[1] !== qs[i][1])).slice(0, 3).map((p) => p[1])])); setPicked(null); } }, [i, qs]);

  const answer = (o: string) => {
    if (picked) return;
    setPicked(o);
    if (o === qs[i][1]) { sc.current += 10 + (left > 25 ? 3 : 0); setScore(sc.current); setRight((r) => r + 1); sfx.good(); } else sfx.bad();
    setTimeout(() => (i + 1 >= N ? finish() : setI(i + 1)), 750);
  };

  if (done) return <TurnDone points={score} sub={`${right} of ${N} decoded`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🧩" />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1 text-[13px] font-extrabold tracking-widest text-ink2"><span>PUZZLE {i + 1}/{N}</span><span className="font-mono text-ink">{score} pts</span></div>
      <Prompt tint={c.tint}>
        <motion.div key={i} initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="emoji py-4 text-[76px] leading-none tracking-wider" style={{ filter: "drop-shadow(0 12px 10px rgba(0,0,0,.14))" }} aria-label="Emoji puzzle">{qs[i][0]}</motion.div>
        <p className="font-extrabold">What does this mean?</p>
      </Prompt>
      <div className="grid gap-2.5">{opts.map((o) => <OptionBtn key={o} label={o} disabled={!!picked} onClick={() => answer(o)} state={picked ? (o === qs[i][1] ? "right" : o === picked ? "wrong" : null) : null} />)}</div>
      <Button variant="ghost" full onClick={finish}>Finish early</Button>
    </div>
  );
}
