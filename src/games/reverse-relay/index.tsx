"use client";
import { useEffect, useRef, useState } from "react";
import { Eye, Mic, Play, RotateCcw, Shuffle, Square } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { PermissionGate } from "@/components/modals/PermissionGate";
import { Prompt, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { clamp, pick } from "@/lib/utils";
import { sfx } from "@/lib/sound";
import { useContent } from "@/lib/content";
import { canRecord, makeClip, playBuffer, startRecording, type Clip, type Recorder } from "@/games/reverse-relay/audio";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

/**
 * REVERSE RELAY — one turn:
 *  1. SPEAKER records a short line while the GUESSER is out of the room.
 *  2. GUESSER hears it reversed, copies the weird sounds into the mic, and hears THEIR copy reversed
 *     (if the copy was good it sounds like the original line).
 *  3. Guesser says what they think was said; the original plays forward; the speaker judges.
 * No-mic version: the speaker reads the line's spelling backwards out loud.
 */
type Step = "intro" | "gate" | "speak" | "review" | "pass" | "listen" | "flip" | "guess" | "reveal" | "manualRead" | "done";
type Verdict = "nailed" | "close" | "missed";
const MAX_ATTEMPTS = 3;

function Wave({ peaks, active, color }: { peaks: number[]; active?: boolean; color: string }) {
  return (
    <div className="flex h-16 items-center justify-center gap-[3px]" aria-hidden>
      {peaks.map((p, i) => <span key={i} className={`w-[5px] rounded-full transition-all ${active ? "animate-pulse" : ""}`} style={{ height: `${Math.max(10, p * 100)}%`, background: color, opacity: active ? 1 : 0.6 }} />)}
    </div>
  );
}

export default function ReverseRelay({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const content = useContent();
  const speaker = ctx.player;
  const idx = ctx.players.findIndex((p) => p.id === speaker.id);
  const guesser = [...ctx.players.slice(idx + 1), ...ctx.players.slice(0, Math.max(0, idx))].find((p) => !p.isBot) ?? null;
  const gName = guesser?.name ?? "your friend";

  const [step, setStep] = useState<Step>("intro");
  const [ideas, setIdeas] = useState<string[]>(() => [...content.relay].sort(() => Math.random() - 0.5).slice(0, 3));
  const [manualPhrase] = useState(() => pick(content.relay));
  const [orig, setOrig] = useState<Clip | null>(null);
  const [attempt, setAttempt] = useState<Clip | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(0);
  const [secs, setSecs] = useState(0);
  const [playing, setPlaying] = useState("");
  const [err, setErr] = useState("");
  const [guess, setGuess] = useState("");
  const [pts, setPts] = useState(0);
  const [sub, setSub] = useState("");

  const rec = useRef<Recorder | null>(null);
  const player = useRef<{ stop: () => void } | null>(null);
  const tick = useRef(0);
  const alive = useRef(true);

  const stopPlay = () => { player.current?.stop(); player.current = null; setPlaying(""); };
  const stopAll = () => { rec.current?.cancel(); rec.current = null; window.clearInterval(tick.current); stopPlay(); setRecording(false); setLevel(0); };
  useEffect(() => { alive.current = true; return () => { alive.current = false; rec.current?.cancel(); window.clearInterval(tick.current); player.current?.stop(); }; }, []);
  useEffect(() => { if (ctx.paused) stopAll(); }, [ctx.paused]);

  const play = (key: string, buf: AudioBuffer) => {
    stopPlay(); setPlaying(key);
    player.current = playBuffer(buf, () => { if (alive.current) setPlaying((k) => (k === key ? "" : k)); });
    if (!player.current) setErr("Audio isn't available on this device.");
  };

  const begin = async (who: "speaker" | "guesser") => {
    if (busy || recording) return;
    setErr(""); stopPlay();
    try {
      const r = await startRecording(setLevel, who === "speaker" ? 8000 : 10000);
      rec.current = r; setRecording(true); setSecs(0);
      tick.current = window.setInterval(() => setSecs((s) => s + 1), 1000);
      const blob = await r.done;
      window.clearInterval(tick.current); rec.current = null;
      if (!alive.current) return;
      setRecording(false); setLevel(0);
      if (!blob) return; // cancelled
      setBusy(true);
      const clip = await makeClip(blob);
      if (!alive.current) return;
      setBusy(false);
      if (clip.buffer.duration < 0.4) { setErr("That was too short or too quiet — hold the phone closer and try again."); return; }
      if (who === "speaker") { setOrig(clip); setStep("review"); }
      else { setAttempt(clip); setAttempts((n) => n + 1); setStep("flip"); }
      sfx.pop();
    } catch {
      if (!alive.current) return;
      window.clearInterval(tick.current); rec.current = null; setRecording(false); setBusy(false); setLevel(0);
      setErr("We couldn't record on this device. You can use the no-mic version instead.");
    }
  };
  const stopRec = () => rec.current?.stop();

  const finish = (v: Verdict) => {
    const g = v === "nailed" ? 3 : v === "close" ? 1 : 0, s = v === "nailed" ? 2 : v === "close" ? 1 : 0;
    if (guesser) {
      if (g) ctx.award(guesser.id, g, "Decoded the reversed voice");
      if (s) ctx.award(speaker.id, s, "Clear reversed voice");
      setPts(g); setSub(g || s ? `${guesser.name} +${g} · ${speaker.name} +${s}` : "Nobody scored this time.");
    } else { if (g + s) ctx.award(speaker.id, g + s); setPts(g + s); setSub(""); }
    stopAll(); setOrig(null); setAttempt(null); // recordings are discarded here
    setStep("done"); g > 0 ? sfx.good() : sfx.bad();
  };

  if (step === "done") return <TurnDone points={pts} sub={sub} emoji="🎯" title={pts >= 3 ? "Decoded it!" : pts > 0 ? "So close!" : "Lost in reverse"} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} />;

  const micBtn = (who: "speaker" | "guesser", label: string) => recording
    ? <div className="grid place-items-center rounded-card bg-white p-6 text-center shadow-card">
        <motion.span animate={{ scale: 1 + clamp(level, 0, 0.3) * 3 }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="grid h-24 w-24 place-items-center rounded-full bg-coral text-white"><Mic className="h-10 w-10" aria-hidden /></motion.span>
        <p role="status" className="mt-3 text-[18px] font-extrabold">Recording… {secs}s</p>
        <p className="text-[13px] text-ink2">Say it clearly, then tap stop.</p>
        <Button className="mt-4" size="lg" icon={<Square className="h-5 w-5" aria-hidden />} onClick={stopRec} style={{ background: c.solid, color: c.ink }}>Stop</Button>
      </div>
    : <Button size="lg" full loading={busy} icon={<Mic className="h-5 w-5" aria-hidden />} onClick={() => begin(who)} style={{ background: c.solid, color: c.ink }}>{busy ? "Flipping…" : label}</Button>;

  const note = err && <p role="alert" className="rounded-2xl bg-coral-tint p-3 text-center text-[13.5px] font-semibold text-[#D6343C]">{err}</p>;

  return (
    <div className="space-y-4">
      {step === "intro" && (
        <>
          <Prompt tint={c.tint}>
            <span className="emoji text-[60px]" style={{ filter: "drop-shadow(0 10px 10px rgba(0,0,0,.15))" }}>🔁</span>
            <p className="mt-1 text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>{speaker.name.toUpperCase()} SPEAKS</p>
            <h2 className="mt-2 text-[24px] font-extrabold leading-snug">Send {gName} out of the room 🚪</h2>
            <p className="mt-1 text-[14px] text-ink2">Record a short line — a joke, a meme, anything (2–6 seconds). {gName} must decode it from the backwards sound.</p>
          </Prompt>
          <div className="rounded-card bg-white p-4 shadow-card">
            <div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-extrabold tracking-widest text-ink2">NEED AN IDEA?</p>
              <button onClick={() => setIdeas([...content.relay].sort(() => Math.random() - 0.5).slice(0, 3))} className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-[13px] font-bold active:scale-95"><Shuffle className="h-4 w-4" aria-hidden />Shuffle</button></div>
            <ul className="space-y-1.5">{ideas.map((t) => <li key={t} className="rounded-xl bg-soft px-3 py-2 text-[15px] font-semibold">“{t}”</li>)}</ul>
          </div>
          <div className="grid gap-2.5">
            {canRecord()
              ? <Button size="lg" icon={<Mic className="h-5 w-5" aria-hidden />} onClick={() => setStep("gate")} style={{ background: c.solid, color: c.ink }}>I'm ready — record</Button>
              : <p className="rounded-2xl bg-soft p-3 text-center text-[13.5px] text-ink2">Recording isn't supported in this browser — use the no-mic version.</p>}
            <Button size="lg" variant="soft" onClick={() => setStep("manualRead")}>Play without a mic</Button>
          </div>
        </>
      )}

      {step === "gate" && <PermissionGate kind="mic" onGranted={() => setStep("speak")} onSkip={() => setStep("manualRead")} skipLabel="Play without a mic" />}

      {step === "speak" && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>{speaker.name.toUpperCase()} · RECORD YOUR LINE</p><h2 className="mt-2 text-[22px] font-extrabold">Make sure {gName} can't hear 🤫</h2><p className="mt-1 text-[14px] text-ink2">Up to 8 seconds. Speak clearly.</p></Prompt>
          {micBtn("speaker", "Tap to record")}{note}
          {err.includes("no-mic") && <Button variant="soft" full onClick={() => setStep("manualRead")}>Use the no-mic version</Button>}
        </>
      )}

      {step === "review" && orig && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>GOT IT</p><h2 className="mt-1 text-[22px] font-extrabold">Check your recording</h2></Prompt>
          <div className="rounded-card bg-white p-4 shadow-card">
            <Wave peaks={orig.peaks} active={playing === "orig"} color={c.solid} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="soft" icon={<Play className="h-4 w-4" aria-hidden />} onClick={() => play("orig", orig.buffer)}>Hear it</Button>
              <Button variant="soft" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={() => { stopPlay(); setOrig(null); setStep("speak"); }}>Re-record</Button>
            </div>
          </div>
          <Button size="lg" full onClick={() => { stopPlay(); setStep("pass"); }} style={{ background: c.solid, color: c.ink }}>Call {gName} back in</Button>
        </>
      )}

      {step === "pass" && (
        <Prompt tint={c.tint} className="py-10">
          <span className="emoji text-[64px]">📱</span>
          <h2 className="mt-2 text-[26px] font-extrabold">Pass the phone to {gName}</h2>
          <p className="mx-auto mt-1 max-w-xs text-[14.5px] text-ink2">{speaker.name}, say nothing — no hints! 🤐</p>
          <Button size="lg" className="mt-6 min-w-[220px]" onClick={() => { sfx.go(); setStep("listen"); }} style={{ background: c.solid, color: c.ink }}>I'm {guesser ? guesser.name : "ready"}</Button>
        </Prompt>
      )}

      {step === "listen" && orig && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>{gName.toUpperCase()} · LISTEN BACKWARDS</p><h2 className="mt-2 text-[22px] font-extrabold">What does this sound like? 👂</h2><p className="mt-1 text-[14px] text-ink2">Replay as much as you like, then copy the <b>sounds</b> (not words) into the mic.</p></Prompt>
          <div className="rounded-card bg-white p-4 shadow-card">
            <Wave peaks={[...orig.peaks].reverse()} active={playing === "rev"} color={c.solid} />
            <Button full className="mt-3" size="lg" variant="soft" icon={<Play className="h-5 w-5" aria-hidden />} onClick={() => play("rev", orig.reversed)}>Play reversed</Button>
          </div>
          {micBtn("guesser", `Record my copy (try ${attempts + 1}/${MAX_ATTEMPTS})`)}{note}
          {attempts > 0 && !recording && <Button variant="ghost" full onClick={() => setStep("guess")}>Skip to my guess</Button>}
        </>
      )}

      {step === "flip" && orig && attempt && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>THE MAGIC MOMENT ✨</p><h2 className="mt-2 text-[22px] font-extrabold">Your copy, flipped back</h2><p className="mt-1 text-[14px] text-ink2">If you copied the sounds well, this will sound like the real line!</p></Prompt>
          <div className="rounded-card bg-white p-4 shadow-card">
            <Wave peaks={[...attempt.peaks].reverse()} active={playing === "flip"} color={c.solid} />
            <Button full className="mt-3" size="lg" icon={<Play className="h-5 w-5" aria-hidden />} onClick={() => play("flip", attempt.reversed)} style={{ background: c.solid, color: c.ink }}>Hear my copy flipped</Button>
            <Button full className="mt-2" variant="soft" onClick={() => play("rev", orig.reversed)}>Hear the original (reversed) again</Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="soft" disabled={attempts >= MAX_ATTEMPTS} icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={() => { stopPlay(); setAttempt(null); setStep("listen"); }}>{attempts >= MAX_ATTEMPTS ? "No tries left" : `Try again (${attempts}/${MAX_ATTEMPTS})`}</Button>
            <Button onClick={() => { stopPlay(); setStep("guess"); }} style={{ background: c.solid, color: c.ink }}>I have a guess</Button>
          </div>
        </>
      )}

      {step === "guess" && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>{gName.toUpperCase()} · YOUR GUESS</p><h2 className="mt-2 text-[22px] font-extrabold">What did {speaker.name} say? 🤔</h2><p className="mt-1 text-[14px] text-ink2">Type it in any language — or just say it out loud.</p></Prompt>
          <label className="block"><span className="sr-only">Your guess</span>
            <input value={guess} onChange={(e) => setGuess(e.target.value.slice(0, 120))} placeholder="I think they said…" className="h-14 w-full rounded-[18px] bg-white px-4 text-[17px] font-semibold shadow-card ring-1 ring-line outline-none focus:ring-2" />
          </label>
          <Button size="lg" full onClick={() => { sfx.go(); setStep("reveal"); }} style={{ background: c.solid, color: c.ink }}>Reveal the answer</Button>
        </>
      )}

      {step === "reveal" && (
        <>
          <Prompt tint={c.tint}><p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>THE REVEAL</p><h2 className="mt-2 text-[22px] font-extrabold">{gName}'s guess: {guess.trim() ? `“${guess.trim()}”` : "no idea 😅"}</h2></Prompt>
          {orig && (
            <div className="rounded-card bg-white p-4 shadow-card">
              <Wave peaks={orig.peaks} active={playing === "orig"} color={c.solid} />
              <Button full className="mt-3" size="lg" icon={<Play className="h-5 w-5" aria-hidden />} onClick={() => play("orig", orig.buffer)} style={{ background: c.solid, color: c.ink }}>Play the real line</Button>
            </div>
          )}
          <p className="text-center text-[14px] font-bold text-ink2">{speaker.name}, be honest — how close was it?</p>
          <div className="grid gap-2">
            <Button size="lg" onClick={() => finish("nailed")} style={{ background: c.solid, color: c.ink }}>🎯 Nailed it</Button>
            <Button size="lg" variant="soft" onClick={() => finish("close")}>🤏 Close</Button>
            <Button size="lg" variant="soft" onClick={() => finish("missed")}>😵 Missed</Button>
          </div>
        </>
      )}

      {step === "manualRead" && (
        <>
          <Prompt tint={c.tint}>
            <p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>NO-MIC VERSION · {speaker.name.toUpperCase()}</p>
            <p className="mt-2 text-[14px] text-ink2">Only {speaker.name} looks! Read this backwards spelling out loud, sound by sound. {gName} must work out the real phrase.</p>
            <p className="mt-3 break-words font-mono text-[26px] font-bold leading-snug">{[...manualPhrase.toLowerCase()].reverse().join("")}</p>
          </Prompt>
          <Button size="lg" full onClick={() => setStep("guess")} style={{ background: c.solid, color: c.ink }}>{gName} has a guess</Button>
          <p className="text-center text-[13px] text-ink2">Real phrase (hide it!): <button className="inline-flex items-center gap-1 font-bold underline" onClick={() => setErr((e) => (e ? "" : `“${manualPhrase}”`))}><Eye className="h-4 w-4" aria-hidden />{err || "tap to peek"}</button></p>
        </>
      )}
    </div>
  );
}
