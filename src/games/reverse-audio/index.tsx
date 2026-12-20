"use client";
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/buttons/Button";
import { OptionBtn, Prompt, TurnDone } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { getAudio, sfx } from "@/lib/sound";
import { renderTune } from "@/lib/tunes";
import { useContent } from "@/lib/content";
import { shuffle } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

export default function ReverseAudio({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const tunes = useContent().tunes;
  const NAMES = Object.keys(tunes);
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
    renderTune(tunes[tune], true).then((b) => { buf.current = b; });
    return () => { try { src.current?.stop(); } catch { /* noop */ } };
  }, [qi, tune, done]);

  const play = async (reverse = true) => {
    const a = getAudio(); if (!a) return;
    let b = buf.current;
    if (!b) b = await renderTune(tunes[tune], true);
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
