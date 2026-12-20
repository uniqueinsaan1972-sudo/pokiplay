"use client";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { motion } from "framer-motion";
import { OptionBtn, Prompt, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { getAudio, sfx } from "@/lib/sound";
import { shuffle } from "@/lib/utils";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

/** Every sound is synthesised live with WebAudio — no files. */
function noise(a: AudioContext, dur: number) {
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = b; return s;
}
function osc(a: AudioContext, type: OscillatorType, t0: number, dur: number, f0: number, f1?: number, gain = 0.25) {
  const o = a.createOscillator(); const g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}

const SOUNDS: { id: string; emoji: string; play: (a: AudioContext) => void }[] = [
  { id: "Doorbell", emoji: "🔔", play: (a) => { const t = a.currentTime; osc(a, "sine", t, 0.9, 659); osc(a, "sine", t + 0.55, 1.2, 523); } },
  { id: "Siren", emoji: "🚨", play: (a) => { const t = a.currentTime; for (let i = 0; i < 3; i++) { osc(a, "square", t + i * 0.8, 0.4, 600, 1000, 0.12); osc(a, "square", t + i * 0.8 + 0.4, 0.4, 1000, 600, 0.12); } } },
  { id: "Heartbeat", emoji: "💓", play: (a) => { const t = a.currentTime; for (let i = 0; i < 4; i++) { osc(a, "sine", t + i * 0.8, 0.18, 70, 40, 0.6); osc(a, "sine", t + i * 0.8 + 0.22, 0.15, 60, 35, 0.45); } } },
  { id: "Laser", emoji: "🔫", play: (a) => { const t = a.currentTime; for (let i = 0; i < 3; i++) osc(a, "sawtooth", t + i * 0.45, 0.3, 1800, 200, 0.14); } },
  { id: "Rain", emoji: "🌧️", play: (a) => { const n = noise(a, 3); const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2500; const g = a.createGain(); g.gain.value = 0.35; n.connect(f).connect(g).connect(a.destination); n.start(); } },
  { id: "Bird", emoji: "🐦", play: (a) => { const t = a.currentTime; for (let i = 0; i < 5; i++) osc(a, "sine", t + i * 0.28, 0.14, 2200 + (i % 2) * 600, 3400, 0.18); } },
  { id: "Phone ring", emoji: "📞", play: (a) => { const t = a.currentTime; for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { osc(a, "square", t + k * 1.3 + i * 0.07, 0.05, 1400, undefined, 0.06); osc(a, "square", t + k * 1.3 + i * 0.07, 0.05, 1700, undefined, 0.06); } } },
  { id: "Clock tick", emoji: "⏰", play: (a) => { const t = a.currentTime; for (let i = 0; i < 6; i++) osc(a, "square", t + i * 0.5, 0.03, i % 2 ? 1500 : 1200, undefined, 0.2); } },
  { id: "Applause", emoji: "👏", play: (a) => { const n = noise(a, 2.4); const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200; const g = a.createGain(); const t = a.currentTime; for (let i = 0; i < 40; i++) g.gain.setValueAtTime(Math.random() * 0.4, t + i * 0.06); n.connect(f).connect(g).connect(a.destination); n.start(); } },
];

export default function SoundDetective({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const Q = 3;
  const content = useContent();
  const pool = SOUNDS.filter((x) => !content.soundsOff.includes(x.id));
  const [qs] = useState(() => shuffle(pool).slice(0, Q));
  const [i, setI] = useState(0);
  const [opts, setOpts] = useState<typeof SOUNDS>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [plays, setPlays] = useState(0);
  const [on, setOn] = useState(false);

  useEffect(() => { if (i < Q) { setOpts(shuffle([qs[i], ...shuffle(pool.filter((s) => s.id !== qs[i].id)).slice(0, 3)])); setPicked(null); setPlays(0); } }, [i, qs]);

  const play = () => { const a = getAudio(); if (!a) return; qs[i].play(a); setPlays((p) => p + 1); setOn(true); setTimeout(() => setOn(false), 1800); };
  const answer = (id: string) => {
    if (picked) return; setPicked(id);
    if (id === qs[i].id) { setScore((s) => s + 10); ctx.award(ctx.player.id, 10); sfx.good(); } else sfx.bad();
    setTimeout(() => (i + 1 >= Q ? setDone(true) : setI(i + 1)), 1100);
  };

  if (done) return <TurnDone points={score} sub={`${score / 10} of ${Q} identified`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🕵️" />;
  return (
    <div className="space-y-4">
      <p className="text-center text-[13px] font-extrabold tracking-widest text-ink2">MYSTERY SOUND {i + 1} OF {Q}</p>
      <Prompt tint={c.tint}>
        <motion.button whileTap={{ scale: 0.92 }} onClick={play} aria-label="Play mystery sound" className="relative mx-auto grid h-28 w-28 place-items-center rounded-full text-white shadow-lift" style={{ background: c.deep }}>
          {on && [0, 1].map((k) => <motion.span key={k} className="absolute inset-0 rounded-full border-4" style={{ borderColor: c.solid }} initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ repeat: Infinity, duration: 1.4, delay: k * 0.5 }} />)}
          <Play className="relative h-12 w-12 fill-current" />
        </motion.button>
        <p className="mt-4 text-[17px] font-extrabold">What do you hear?</p><p className="text-[13px] text-ink2">Played {plays}× · tap to replay</p>
      </Prompt>
      <div className="grid grid-cols-2 gap-2.5">{opts.map((o) => <OptionBtn key={o.id} label={o.id} emoji={o.emoji} disabled={!!picked} onClick={() => answer(o.id)} state={picked ? (o.id === qs[i].id ? "right" : o.id === picked ? "wrong" : null) : null} />)}</div>
    </div>
  );
}
