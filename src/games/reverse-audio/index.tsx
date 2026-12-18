"use client";
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { OptionBtn, Prompt, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { getAudio, sfx } from "@/lib/sound";
import { shuffle } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

// Public-domain melodies, written as "NOTE:beats". We render them with an OfflineAudioContext and reverse the samples.
const NOTES: Record<string, number> = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33 };
const TUNES: Record<string, string> = {
  "Twinkle Twinkle Little Star": "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2",
  "Happy Birthday": "G4:.75 G4:.25 A4:1 G4:1 C5:1 B4:2 G4:.75 G4:.25 A4:1 G4:1 D5:1 C5:2",
  "Ode to Joy": "E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2",
  "Jingle Bells": "E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:3",
  "Mary Had a Little Lamb": "E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:2 D4:1 D4:1 D4:2 E4:1 G4:1 G4:2",
  "Frère Jacques": "C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2",
};
const NAMES = Object.keys(TUNES);

async function renderReversed(tune: string): Promise<AudioBuffer> {
  const beat = 0.36;
  const seq = TUNES[tune].split(" ").map((s) => { const [n, d] = s.split(":"); return { f: NOTES[n], d: parseFloat(d) * beat }; });
  const total = seq.reduce((s, x) => s + x.d, 0) + 0.4;
  const off = new OfflineAudioContext(1, Math.ceil(44100 * total), 44100);
  let t = 0.05;
  seq.forEach(({ f, d }) => {
    const o = off.createOscillator(); const g = off.createGain();
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.95);
    o.connect(g).connect(off.destination); o.start(t); o.stop(t + d);
    t += d;
  });
  const buf = await off.startRendering();
  buf.getChannelData(0).reverse(); // ← the reverse audio itself
  return buf;
}

export default function ReverseAudio({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const Q = 3;
  const [qi, setQi] = useState(0);
  const [order] = useState(() => shuffle(NAMES).slice(0, Q));
  const tune = order[qi];
  const [opts, setOpts] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  const buf = useRef<AudioBuffer | null>(null);
  const src = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    if (done) return;
    buf.current = null; setPicked(null); setPlays(0);
    setOpts(shuffle([tune, ...shuffle(NAMES.filter((n) => n !== tune)).slice(0, 3)]));
    renderReversed(tune).then((b) => { buf.current = b; });
    return () => { try { src.current?.stop(); } catch { /* noop */ } };
  }, [qi, tune, done]);

  const play = async (reverse = true) => {
    const a = getAudio(); if (!a) return;
    let b = buf.current;
    if (!b) b = await renderReversed(tune);
    if (!reverse) { const copy = a.createBuffer(1, b.length, b.sampleRate); copy.copyToChannel(new Float32Array(b.getChannelData(0)).reverse(), 0); b = copy; }
    try { src.current?.stop(); } catch { /* noop */ }
    const s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.onended = () => setPlaying(false); s.start(); src.current = s; setPlaying(true); setPlays((p) => p + 1);
  };

  const answer = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === tune;
    if (ok) { setScore((s) => s + 10); ctx.award(ctx.player.id, 10); sfx.good(); } else sfx.bad();
  };
  const next = () => (qi + 1 >= Q ? setDone(true) : setQi(qi + 1));

  if (done) return <TurnDone points={score} sub={`${score / 10} of ${Q} correct`} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="🎧" />;

  return (
    <div className="space-y-4">
      <p className="text-center text-[13px] font-extrabold tracking-widest text-ink2">TUNE {qi + 1} OF {Q}</p>
      <Prompt tint={c.tint}>
        <motion.button whileTap={{ scale: 0.92 }} onClick={() => play(true)} aria-label="Play reversed tune" className="mx-auto grid h-28 w-28 place-items-center rounded-full text-white shadow-lift" style={{ background: c.deep }}>
          {playing ? <span className="flex items-end gap-1.5" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <motion.span key={i} className="w-2 rounded-full bg-white" animate={{ height: [10, 38, 14, 30, 10] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />)}</span> : <Play className="h-12 w-12 fill-current" />}
        </motion.button>
        <p className="mt-4 text-[17px] font-extrabold">Which song is playing… backwards?</p>
        <p className="text-[13px] text-ink2">Played {plays}× · replay as much as you like</p>
      </Prompt>
      <div className="grid gap-2.5">{opts.map((o) => <OptionBtn key={o} label={o} disabled={!!picked} onClick={() => answer(o)} state={picked ? (o === tune ? "right" : o === picked ? "wrong" : null) : null} />)}</div>
      {picked && (
        <div className="grid grid-cols-2 gap-2.5"><Button variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={() => play(false)}>Hear original</Button><Button onClick={next}>{qi + 1 >= Q ? "Finish" : "Next tune"}</Button></div>
      )}
    </div>
  );
}
