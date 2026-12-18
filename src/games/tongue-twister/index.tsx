"use client";
import { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { PermissionGate } from "@/components/modals/PermissionGate";
import { Prompt, TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { listen, speechRecognitionSupported } from "@/lib/speech";
import { pick, similarity } from "@/lib/utils";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const TWISTERS = [
  "She sells seashells by the seashore", "Peter Piper picked a peck of pickled peppers", "How much wood would a woodchuck chuck if a woodchuck could chuck wood",
  "Betty Botter bought some butter", "Red lorry yellow lorry", "Unique New York", "Six sticky skeletons", "Fuzzy Wuzzy was a bear", "Toy boat toy boat toy boat",
];

export default function TongueTwister({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [text] = useState(() => pick(TWISTERS));
  const [step, setStep] = useState<"intro" | "gate" | "rec" | "manual" | "done">("intro");
  const [heard, setHeard] = useState("");
  const [pts, setPts] = useState(0);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const stop = useRef<{ stop: () => void } | null>(null);
  const supported = speechRecognitionSupported();

  const finish = (p: number, n: string) => { setPts(p); setNote(n); ctx.award(ctx.player.id, p); setStep("done"); p >= 6 ? sfx.good() : sfx.bad(); };
  const left = useCountdown(ctx, 15, step === "rec", () => stop.current?.stop());

  const start = () => {
    setHeard(""); setErr("");
    stop.current = listen({
      maxMs: 15000, onInterim: setHeard,
      onEnd: (t) => { if (!t) { setErr("Didn't hear anything — try again."); setStep("intro"); return; } const s = similarity(t, text); finish(Math.round(s / 10) + (s >= 90 && left > 7 ? 3 : 0), `${s}% accurate${s >= 90 && left > 7 ? " + speed bonus" : ""}`); },
      onError: () => { setErr("Speech recognition isn't available — friends will judge instead."); setStep("manual"); },
    });
    if (stop.current) setStep("rec");
  };

  if (step === "done") return <TurnDone points={pts} sub={note} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="👅" />;

  return (
    <div className="space-y-4">
      <Prompt tint={c.tint}>
        <span className="emoji text-[52px]">👅</span>
        <h2 className="mt-2 text-[28px] font-extrabold leading-snug">“{text}”</h2>
        <p className="mt-2 text-[14px] text-ink2">Say it clearly. Fast is good — correct is better.</p>
      </Prompt>
      {step === "intro" && (
        <div className="grid gap-2.5">
          {supported && <Button size="lg" icon={<Mic className="h-5 w-5" />} onClick={() => setStep("gate")} style={{ background: c.solid, color: c.ink }}>Start & speak</Button>}
          <Button size="lg" variant="soft" onClick={() => setStep("manual")}>{supported ? "Friends judge instead" : "Say it — friends judge"}</Button>
        </div>
      )}
      {step === "gate" && <PermissionGate kind="mic" onGranted={start} onSkip={() => setStep("manual")} skipLabel="Friends judge instead" />}
      {step === "rec" && (
        <div className="grid place-items-center rounded-card bg-white p-6 text-center shadow-card">
          <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 0.9 }} className="grid h-20 w-20 place-items-center rounded-full bg-coral text-white"><Mic className="h-9 w-9" /></motion.span>
          <p className="mt-3 font-extrabold">Listening…</p><p className="min-h-[1.5em] text-ink2">{heard}</p>
          <Button className="mt-3" variant="dark" icon={<Square className="h-4 w-4 fill-current" />} onClick={() => stop.current?.stop()}>I'm done</Button>
        </div>
      )}
      {step === "manual" && (
        <div className="rounded-card bg-white p-5 shadow-card"><p className="mb-3 text-center text-[14px] text-ink2">{ctx.player.name} says it now — friends decide:</p>
          <div className="grid gap-2"><Button onClick={() => finish(10, "Flawless!")}>🎯 Perfect · 10</Button><Button variant="soft" onClick={() => finish(6, "A few slips")}>😅 A few slips · 6</Button><Button variant="soft" onClick={() => finish(2, "Totally tangled")}>🌀 Tangled · 2</Button></div></div>
      )}
      {err && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-center text-[14px] font-semibold text-[#B8262E]">{err}</p>}
    </div>
  );
}
