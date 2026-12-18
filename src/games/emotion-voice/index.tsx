"use client";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { PermissionGate } from "@/components/modals/PermissionGate";
import { Prompt, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { clamp, pick } from "@/lib/utils";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const LINES = ["I can't believe you did that", "We're going to the beach tomorrow", "Who left the door open", "That was the best pizza ever", "I never said that", "Did you hear that noise"];
type Em = "angry" | "joyful" | "sad" | "scared" | "whisper";
const EMOTIONS: { id: Em; label: string; emoji: string; tip: string }[] = [
  { id: "angry", label: "Furious", emoji: "😡", tip: "Loud and punchy!" }, { id: "joyful", label: "Super excited", emoji: "🤩", tip: "Big energy, big pitch swings!" },
  { id: "sad", label: "Heartbroken", emoji: "😭", tip: "Quiet, low and slow." }, { id: "scared", label: "Terrified", emoji: "😱", tip: "High, shaky and a bit hushed." },
  { id: "whisper", label: "Secret whisper", emoji: "🤫", tip: "Barely any volume — no loud voice!" },
];

type Metrics = { loud: number; peak: number; dyn: number; pitch: number; pitchVar: number; voiced: number };

function autocorr(buf: Float32Array, sr: number): number {
  // simple pitch estimate between 80–500 Hz
  const minLag = Math.floor(sr / 500), maxLag = Math.floor(sr / 80);
  let best = 0, lag = 0;
  for (let l = minLag; l < maxLag; l++) { let s = 0; for (let i = 0; i < buf.length - l; i += 2) s += buf[i] * buf[i + l]; if (s > best) { best = s; lag = l; } }
  let energy = 0; for (let i = 0; i < buf.length; i += 2) energy += buf[i] * buf[i];
  return lag && best > energy * 0.35 ? sr / lag : 0;
}

function score(em: Em, m: Metrics): number {
  const s = (x: number, lo: number, hi: number) => clamp((x - lo) / (hi - lo), 0, 1); // 0..1 ramp
  let v = 0;
  if (em === "angry") v = 0.6 * s(m.loud, 0.05, 0.18) + 0.25 * s(m.dyn, 0.02, 0.1) + 0.15 * (1 - s(m.pitch, 250, 400));
  if (em === "joyful") v = 0.35 * s(m.loud, 0.04, 0.14) + 0.4 * s(m.pitchVar, 15, 70) + 0.25 * s(m.pitch, 160, 300);
  if (em === "sad") v = 0.4 * (1 - s(m.loud, 0.02, 0.1)) + 0.35 * (1 - s(m.pitchVar, 10, 50)) + 0.25 * (1 - s(m.pitch, 130, 230));
  if (em === "scared") v = 0.4 * s(m.pitch, 170, 320) + 0.35 * s(m.pitchVar, 15, 60) + 0.25 * (1 - s(m.loud, 0.1, 0.2));
  if (em === "whisper") v = 0.7 * (1 - s(m.loud, 0.008, 0.05)) + 0.3 * (1 - s(m.voiced, 0.1, 0.5));
  if (m.loud < 0.004) return 0; // silence
  return Math.round(v * 10);
}

export default function EmotionVoice({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [line] = useState(() => pick(LINES));
  const [em] = useState(() => pick(EMOTIONS));
  const [step, setStep] = useState<"intro" | "gate" | "rec" | "result" | "manual" | "done">("intro");
  const [level, setLevel] = useState(0);
  const [m, setM] = useState<Metrics | null>(null);
  const [auto, setAuto] = useState(0);
  const [pts, setPts] = useState(0);
  const [left, setLeft] = useState(4);
  const cleanup = useRef<() => void>(() => {});
  useEffect(() => () => cleanup.current(), []);

  const record = async () => {
    setStep("rec"); setLeft(4);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const a = new AC(); const src = a.createMediaStreamSource(stream); const an = a.createAnalyser(); an.fftSize = 2048; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      const rms: number[] = [], pitches: number[] = [];
      const iv = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        const r = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length); rms.push(r); setLevel(r);
        if (r > 0.02) { const p = autocorr(buf, a.sampleRate); if (p) pitches.push(p); }
      }, 60);
      const cd = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
      const stop = () => { clearInterval(iv); clearInterval(cd); stream.getTracks().forEach((t) => t.stop()); a.close(); };
      cleanup.current = stop;
      setTimeout(() => {
        stop();
        const voicedR = rms.filter((r) => r > 0.012);
        const mean = (x: number[]) => (x.length ? x.reduce((s, y) => s + y, 0) / x.length : 0);
        const sd = (x: number[]) => { const mu = mean(x); return Math.sqrt(mean(x.map((y) => (y - mu) ** 2))); };
        const metrics: Metrics = { loud: mean(voicedR), peak: Math.max(0, ...rms), dyn: sd(voicedR), pitch: mean(pitches), pitchVar: sd(pitches), voiced: voicedR.length / Math.max(1, rms.length) };
        setM(metrics); setAuto(score(em.id, metrics)); setStep("result");
      }, 4000);
    } catch { setStep("manual"); }
  };

  const finish = (p: number) => { setPts(p); ctx.award(ctx.player.id, p); setStep("done"); p >= 6 ? sfx.good() : sfx.bad(); };
  if (step === "done") return <TurnDone points={pts} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji={em.emoji} />;

  return (
    <div className="space-y-4">
      <Prompt tint={c.tint}>
        <span className="emoji text-[64px]" style={{ filter: "drop-shadow(0 10px 10px rgba(0,0,0,.15))" }}>{em.emoji}</span>
        <p className="mt-1 text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>SAY IT… {em.label.toUpperCase()}</p>
        <h2 className="mt-2 text-[27px] font-extrabold leading-snug">“{line}”</h2>
        <p className="mt-1 text-[14px] text-ink2">{em.tip}</p>
      </Prompt>

      {step === "intro" && <div className="grid gap-2.5"><Button size="lg" icon={<Mic className="h-5 w-5" />} onClick={() => setStep("gate")} style={{ background: c.solid, color: c.ink }}>Record (4 sec)</Button><Button size="lg" variant="soft" onClick={() => setStep("manual")}>Friends judge instead</Button></div>}
      {step === "gate" && <PermissionGate kind="mic" onGranted={record} onSkip={() => setStep("manual")} skipLabel="Friends judge instead" />}
      {step === "rec" && (
        <div className="grid place-items-center rounded-card bg-white p-6 text-center shadow-card">
          <motion.span animate={{ scale: 1 + level * 4 }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="grid h-24 w-24 place-items-center rounded-full bg-coral text-white"><Mic className="h-10 w-10" /></motion.span>
          <p className="mt-3 text-[18px] font-extrabold">Recording… {left}s</p><p className="text-[13px] text-ink2">Analysed on your device — nothing is saved.</p>
        </div>
      )}
      {step === "result" && m && (
        <div className="space-y-3 rounded-card bg-white p-5 shadow-card">
          <p className="text-center text-[13px] font-extrabold tracking-widest text-ink2">VOICE ANALYSIS</p>
          <p className="text-center font-mono text-[48px] font-bold">{auto}<span className="text-[18px] text-ink2">/10</span></p>
          {[["Volume", m.loud / 0.2], ["Energy", m.dyn / 0.1], ["Pitch", m.pitch / 400], ["Pitch swing", m.pitchVar / 80]].map(([l, v]) => (
            <div key={l as string}><div className="mb-1 flex justify-between text-[12.5px] font-bold text-ink2"><span>{l as string}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-surface"><motion.div className="h-full rounded-full" style={{ background: c.solid }} initial={{ width: 0 }} animate={{ width: `${clamp(v as number, 0.03, 1) * 100}%` }} /></div></div>))}
          {auto === 0 && <p className="rounded-2xl bg-coral-tint p-3 text-center text-[13.5px] font-semibold text-[#B8262E]">We barely heard anything. Check the mic or let friends judge.</p>}
          <Button size="lg" full onClick={() => finish(auto)}>Accept {auto} pts</Button>
          <div className="grid grid-cols-2 gap-2"><Button variant="soft" onClick={() => finish(10)}>Friends: nailed it · 10</Button><Button variant="soft" onClick={() => finish(4)}>Friends: meh · 4</Button></div>
          <Button variant="ghost" full onClick={() => setStep("gate")}>Try again</Button>
        </div>
      )}
      {step === "manual" && <div className="rounded-card bg-white p-5 shadow-card"><p className="mb-3 text-center text-[14px] text-ink2">{ctx.player.name} performs it live — friends vote:</p><div className="grid gap-2"><Button onClick={() => finish(10)}>🎭 Oscar-worthy · 10</Button><Button variant="soft" onClick={() => finish(6)}>👍 Convincing · 6</Button><Button variant="soft" onClick={() => finish(2)}>😐 Not really · 2</Button></div></div>}
    </div>
  );
}
