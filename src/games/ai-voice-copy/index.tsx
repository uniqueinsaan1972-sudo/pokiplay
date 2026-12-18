"use client";
import { useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { PermissionGate } from "@/components/modals/PermissionGate";
import { Prompt, StarRating, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { listen, speak, speechRecognitionSupported, speechSynthesisSupported } from "@/lib/speech";
import { pick, similarity } from "@/lib/utils";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const PHRASES = [
  "The purple penguin plays piano at midnight", "Banana pancakes make my mondays magnificent", "Please tell the llama I said hello",
  "My robot butler burned the breakfast again", "Seven silly squirrels stole my sandwich", "Who let the cat drive the school bus",
  "Dinosaurs definitely deserve dessert", "I would like a thousand tiny tacos", "The wizard forgot his wifi password",
];

export default function AIVoiceCopy({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [phrase] = useState(() => pick(PHRASES));
  const [voice] = useState(() => ({ pitch: 0.4 + Math.random() * 1.6, rate: 0.8 + Math.random() * 0.6, voice: Math.floor(Math.random() * 6) }));
  const [step, setStep] = useState<"intro" | "gate" | "rec" | "manual" | "done">("intro");
  const [heard, setHeard] = useState("");
  const [pts, setPts] = useState(0);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const stopRef = useRef<{ stop: () => void } | null>(null);
  const [rec, setRec] = useState(false);
  const canSpeak = speechSynthesisSupported();

  const finish = (p: number, n: string) => { setPts(p); setNote(n); ctx.award(ctx.player.id, p); setStep("done"); p >= 7 ? sfx.good() : sfx.bad(); };
  const hear = () => { if (!speak(phrase, voice)) setErr("Your browser can't speak aloud — read the phrase yourself and use the manual rating."); };
  const startRec = () => {
    setHeard(""); setErr(""); setRec(true);
    stopRef.current = listen({
      maxMs: 8000, onInterim: setHeard,
      onEnd: (t) => { setRec(false); if (!t) { setErr("We didn't catch anything. Try again, a bit louder."); return; } const s = similarity(t, phrase); finish(Math.round(s / 10), `${s}% match — heard “${t}”`); },
      onError: () => { setRec(false); setErr("Speech recognition isn't available right now — switch to friend rating."); },
    });
    if (!stopRef.current) setRec(false);
  };

  if (step === "done") return <TurnDone points={pts} sub={note} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🦜" />;

  return (
    <div className="space-y-4">
      <Prompt tint={c.tint}>
        <span className="emoji text-[56px]">🦜</span>
        <p className="mt-1 text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>COPY THE AI</p>
        <h2 className="mt-2 text-[26px] font-extrabold leading-snug">“{phrase}”</h2>
        <Button className="mt-4" variant="white" icon={<Volume2 className="h-5 w-5" />} onClick={hear} disabled={!canSpeak}>{canSpeak ? "Hear the AI voice" : "Voice unavailable"}</Button>
        <p className="mt-2 text-[12.5px] text-ink2">Pitch {voice.pitch.toFixed(1)} · Speed {voice.rate.toFixed(1)}×</p>
      </Prompt>

      {step === "intro" && (
        <div className="grid gap-2.5">
          {speechRecognitionSupported() ? <Button size="lg" icon={<Mic className="h-5 w-5" />} onClick={() => setStep("gate")} style={{ background: c.solid, color: c.ink }}>Record my copy</Button> : <p className="rounded-2xl bg-soft p-3 text-center text-[14px] text-ink2">Speech scoring isn't supported in this browser — friends will rate instead.</p>}
          <Button size="lg" variant="soft" onClick={() => setStep("manual")}>{speechRecognitionSupported() ? "Friends rate instead" : "Say it, then rate"}</Button>
        </div>
      )}
      {step === "gate" && <PermissionGate kind="mic" onGranted={() => { setStep("rec"); startRec(); }} onSkip={() => setStep("manual")} skipLabel="Use friend rating instead" />}
      {step === "rec" && (
        <div className="grid place-items-center rounded-card bg-white p-6 text-center shadow-card">
          <motion.span animate={rec ? { scale: [1, 1.18, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }} className="grid h-24 w-24 place-items-center rounded-full bg-coral text-white"><Mic className="h-10 w-10" /></motion.span>
          <p className="mt-3 font-extrabold">{rec ? "Listening… say it now" : "Ready"}</p>
          <p className="mt-1 min-h-[1.5em] text-[15px] text-ink2">{heard}</p>
          {rec ? <Button className="mt-3" variant="dark" icon={<Square className="h-4 w-4 fill-current" />} onClick={() => stopRef.current?.stop()}>Stop</Button> : <div className="mt-3 grid w-full gap-2"><Button onClick={startRec}>Try again</Button><Button variant="ghost" onClick={() => setStep("manual")}>Friends rate instead</Button></div>}
        </div>
      )}
      {step === "manual" && <div className="rounded-card bg-white p-5 shadow-card"><p className="mb-3 text-center text-[14px] text-ink2">{ctx.player.name}, say it out loud now!</p><StarRating onRate={(s) => finish(s * 2, `${s} star${s > 1 ? "s" : ""} from friends`)} /></div>}
      {err && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-center text-[14px] font-semibold text-[#B8262E]">{err}</p>}
    </div>
  );
}
