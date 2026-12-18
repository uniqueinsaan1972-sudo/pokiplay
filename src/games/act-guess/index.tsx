"use client";
import { useRef, useState } from "react";
import { Eye, SkipForward } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { Avatar } from "@/components/cards/Avatar";
import { TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { shuffle } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const WORDS: [string, string][] = [
  ["Elephant", "🐘"], ["Brushing teeth", "🪥"], ["Surfing", "🏄"], ["Astronaut", "🧑‍🚀"], ["Playing guitar", "🎸"], ["Cooking pasta", "🍝"], ["Sleepwalking", "😴"],
  ["Monkey", "🐒"], ["Dentist", "🦷"], ["Taking a selfie", "🤳"], ["Ice skating", "⛸️"], ["Zombie", "🧟"], ["Boxing", "🥊"], ["Photographer", "📷"], ["Penguin", "🐧"],
  ["Magician", "🪄"], ["Riding a horse", "🐎"], ["Waiter", "🍽️"], ["Pirate", "🏴‍☠️"], ["Vacuuming", "🧹"],
];

export default function ActGuess({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [deck] = useState(() => shuffle(WORDS));
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"secret" | "act" | "who" | "done">("secret");
  const [peek, setPeek] = useState(false);
  const [score, setScore] = useState(0);
  const [guessed, setGuessed] = useState(0);
  const guessers = ctx.players.filter((p) => p.id !== ctx.player.id);
  const total = useRef(0);

  const end = () => { if (phase === "done") return; setPhase("done"); };
  const left = useCountdown(ctx, 45, phase === "act" || phase === "who", end);

  const [w, e] = deck[i % deck.length];

  const correct = (gid: string) => {
    ctx.award(gid, 10, `Guessed “${w}”`); ctx.award(ctx.player.id, 5, "Acted well");
    total.current += 5; setScore(total.current); setGuessed((g) => g + 1); sfx.good();
    setI((x) => x + 1); setPhase(left > 1 ? "secret" : "done"); setPeek(false);
  };

  if (phase === "done") return <TurnDone points={score} title={guessed ? "Great acting!" : "Nobody got it…"} sub={`${guessed} word${guessed === 1 ? "" : "s"} guessed. Guessers earned points too.`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🎭" />;

  if (phase === "secret")
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-[32px] bg-white p-6 shadow-card">
          <Avatar avatar={ctx.player.avatar} size={72} ring />
          <h2 className="mt-3 text-[24px] font-extrabold">{ctx.player.name} is the actor</h2>
          <p className="mt-1 text-ink2">Everyone else look away. Hold the button to see your secret word.</p>
          <button
            onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)} onContextMenu={(ev) => ev.preventDefault()}
            className="mt-5 grid h-44 w-full touch-none select-none place-items-center rounded-[28px] transition active:scale-[0.98]" style={{ background: peek ? c.tint : "#17191D", color: peek ? "#17191D" : "#fff" }} aria-label="Hold to reveal the word">
            {peek ? <motion.div initial={{ scale: 0.7 }} animate={{ scale: 1 }}><span className="emoji text-[54px]">{e}</span><p className="text-[32px] font-extrabold">{w}</p></motion.div> : <span className="inline-flex items-center gap-2 text-[18px] font-extrabold"><Eye className="h-6 w-6" aria-hidden /> Hold to reveal</span>}
          </button>
        </div>
        <Button size="lg" full onClick={() => { setPhase("act"); sfx.go(); }} style={{ background: c.solid, color: c.ink }}>Start acting ({left}s)</Button>
      </div>
    );

  if (phase === "who")
    return (
      <div className="rounded-[32px] bg-white p-6 shadow-card"><h2 className="text-center text-[24px] font-extrabold">Who guessed “{w}”?</h2>
        <div className="mt-4 grid gap-2.5">{guessers.map((g) => <button key={g.id} onClick={() => correct(g.id)} className="flex items-center gap-3 rounded-2xl bg-soft p-3 text-left font-extrabold transition active:scale-[0.98]"><Avatar avatar={g.avatar} size={44} />{g.name}<span className="ml-auto text-[13px] text-ink2">+10</span></button>)}</div>
        <Button variant="ghost" full className="mt-3" onClick={() => setPhase("act")}>Cancel</Button></div>
    );

  return (
    <div className="space-y-4">
      <div className="grid h-56 place-items-center rounded-[32px] text-center" style={{ background: c.tint }}>
        <div><span className="emoji animate-floaty text-[72px]">🎭</span><p className="mt-1 text-[22px] font-extrabold">No talking!</p><p className="text-ink2">{ctx.player.name} is acting · {guessed} guessed</p></div>
      </div>
      <Button size="lg" full onClick={() => (guessers.length ? setPhase("who") : correct(ctx.player.id))} style={{ background: c.solid, color: c.ink }}>✅ Got it!</Button>
      <div className="grid grid-cols-2 gap-2.5"><Button variant="soft" icon={<SkipForward className="h-4 w-4" />} onClick={() => { setI((x) => x + 1); setPhase("secret"); setPeek(false); }}>Skip word</Button><Button variant="soft" onClick={end}>End turn</Button></div>
    </div>
  );
}
