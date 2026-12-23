"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle, Pause, Play, RotateCcw, X } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { AnimatedNumber } from "@/components/cards/ui";
import { Button } from "@/components/buttons/Button";
import { Modal } from "@/components/modals/Modal";
import { ACCENTS } from "@/config/theme";
import { GAME_COMPONENTS } from "@/games/registry";
import type { GameCtx } from "@/games/types";
import type { GameMeta, LogEntry, Player } from "@/types";
import { mmss, cn } from "@/lib/utils";
import { sfx } from "@/lib/sound";

/**
 * Reusable gameplay frame (PAGE 10): title · round · timer · turn · scores · instructions · pause/exit.
 * Owns players, turn order, scores and the per-turn mount of the game module.
 */
export function GameRunner({ game, players, rounds, onFinish, onExit, onLive }: {
  game: GameMeta; players: Player[]; rounds: number;
  onFinish: (scores: Record<string, number>, log: LogEntry[]) => void;
  onExit: () => void;
  onLive?: (live: { round: number; turnPlayerId: string; scores: Record<string, number> }) => void;
}) {
  const n = players.length;
  const oneShot = !!game.oneShot; // everyone plays together in a single turn
  const totalTurns = oneShot ? 1 : n * rounds;
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<"handoff" | "play">(game.oneShot ? "play" : "handoff");
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(players.map((p) => [p.id, 0])));
  const [log, setLog] = useState<LogEntry[]>([]);
  const [paused, setPaused] = useState(false);
  const [help, setHelp] = useState(false);
  const [hud, setHud] = useState<number | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const memory = useRef<Record<string, unknown>>({});
  const [session, setSession] = useState(0); // bump to restart

  const player = players[turn % n];
  const round = Math.floor(turn / n) + 1;
  const c = ACCENTS[game.color];
  const Game = GAME_COMPONENTS[game.id];

  const award = useCallback((id: string, pts: number, note?: string) => {
    setScores((s) => ({ ...s, [id]: Math.max(0, (s[id] ?? 0) + pts) }));
    setLog((l) => [...l, { round, playerId: id, pts, note }]);
  }, [round]);

  const finishTurn = useCallback(() => {
    setHud(null);
    if (turn + 1 >= totalTurns) { sfx.win(); onFinish(scoresRef.current, logRef.current); return; }
    setTurn((t) => t + 1); setPhase("handoff");
  }, [turn, totalTurns, onFinish]);

  const scoresRef = useRef(scores); scoresRef.current = scores;
  const logRef = useRef(log); logRef.current = log;

  useEffect(() => { onLive?.({ round, turnPlayerId: player.id, scores }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [turn, scores]);

  // solo play skips hand-off after the first turn; bots auto-play
  useEffect(() => {
    if (phase === "handoff" && n === 1 && turn > 0) setPhase("play");
  }, [phase, n, turn]);

  const botTurn = phase === "play" && player.isBot && !oneShot;
  useEffect(() => {
    if (!botTurn || paused) return;
    const t = setTimeout(() => {
      const pts = Math.round(Math.random() * game.botMax * 0.7 + game.botMax * 0.1);
      award(player.id, pts, "Bot turn");
      setTimeout(finishTurn, 250);
    }, 1500);
    return () => clearTimeout(t);
  }, [botTurn, paused, player.id, game.botMax, award, finishTurn]);

  const restart = () => {
    setScores(Object.fromEntries(players.map((p) => [p.id, 0]))); setLog([]); setTurn(0); setPhase(oneShot ? "play" : "handoff");
    memory.current = {}; setHud(null); setPaused(false); setSession((s) => s + 1); sfx.pop();
  };

  const ctx: GameCtx = useMemo(() => ({
    player, players, round, rounds, turn, totalTurns, scores, paused, memory: memory.current, award, finishTurn, setHudTimer: setHud,
  }), [player, players, round, rounds, turn, totalTurns, scores, paused, award, finishTurn]);

  const ranking = [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-6 pt-3 safe-top" style={{ background: `linear-gradient(180deg, ${c.tint} 0%, #fff 320px)` }}>
      {/* HUD */}
      <header className="glass sticky top-3 z-30 flex items-center gap-2 rounded-full p-1.5">
        <button aria-label="Pause" onClick={() => setPaused(true)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90"><Pause className="h-5 w-5" /></button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[15px] font-extrabold leading-tight">{game.title}</p>
          <p className="text-[12px] font-bold text-ink2">{oneShot ? `${n} players · all at once` : `Round ${round} of ${rounds} · Turn ${turn + 1}/${totalTurns}`}</p>
        </div>
        <div aria-live="off" aria-label="Timer" className={cn("grid h-11 min-w-[64px] place-items-center rounded-full px-3 font-mono text-[18px] font-bold transition-colors", hud !== null && hud <= 5 ? "bg-coral text-white" : "bg-white shadow-card")}>{hud !== null ? mmss(hud) : "–:––"}</div>
        <button aria-label="How to play" onClick={() => setHelp(true)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90"><HelpCircle className="h-5 w-5" /></button>
      </header>

      {/* Turn + scoreboard */}
      {!oneShot && <div className="mt-4 flex items-center gap-3">
        <Avatar avatar={player.avatar} size={46} ring />
        <div className="min-w-0 flex-1"><p className="text-[12px] font-bold text-ink2">{player.isBot ? "Bot's turn" : "Now playing"}</p><p className="truncate text-[20px] font-extrabold leading-tight">{player.name}</p></div>
      </div>}
      <ul className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" aria-label="Scores">
        {ranking.map((p) => (
          <motion.li layout key={p.id} className={cn("flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5", p.id === player.id ? "bg-ink text-white" : "bg-white shadow-card")}>
            <Avatar avatar={p.avatar} size={28} /><span className="max-w-[80px] truncate text-[13px] font-bold">{p.name}</span><AnimatedNumber value={scores[p.id] ?? 0} className="font-mono text-[14px] font-bold" />
          </motion.li>
        ))}
      </ul>

      {/* Main interaction area */}
      <main className="relative mt-4 flex-1">
        <AnimatePresence mode="wait">
          {phase === "handoff" ? (
            <motion.section key={`h${turn}${session}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="grid place-items-center rounded-[32px] bg-white p-8 text-center shadow-card">
              {(turn % n === 0) && <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mb-3 rounded-full px-4 py-1.5 text-[14px] font-extrabold" style={{ background: c.solid, color: c.ink }}>Round {round}</motion.p>}
              <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 280, damping: 13 }}><Avatar avatar={player.avatar} size={104} ring /></motion.div>
              <h2 className="mt-4 text-[30px] font-extrabold">{n > 1 ? (player.isBot ? `${player.name} is up` : `Pass to ${player.name}`) : "Ready?"}</h2>
              <p className="mt-1 max-w-xs text-[15px] text-ink2">{game.tagline}</p>
              <Button size="lg" className="mt-6 min-w-[220px]" onClick={() => { sfx.go(); setPhase("play"); }} style={{ background: c.solid, color: c.ink }} icon={<Play className="h-5 w-5 fill-current" />}>{player.isBot ? "Watch bot play" : "I'm ready"}</Button>
            </motion.section>
          ) : botTurn ? (
            <motion.section key={`b${turn}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid place-items-center rounded-[32px] bg-white p-10 text-center shadow-card">
              <span className="emoji animate-floaty text-[72px]">🤖</span><p className="mt-2 text-[20px] font-extrabold">{player.name} is thinking…</p>
            </motion.section>
          ) : (
            <motion.section key={`g${turn}${session}`} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {Game ? <Game ctx={ctx} game={game} /> : null}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <Modal open={help} onClose={() => setHelp(false)} title="How to play">
        <ol className="space-y-2.5">{game.howTo.map((t, i) => <li key={i} className="flex gap-3 rounded-2xl bg-soft p-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-[13px] font-bold" style={{ background: c.solid, color: c.ink }}>{i + 1}</span><span className="text-[15px]">{t}</span></li>)}</ol>
      </Modal>

      <Modal open={paused} onClose={() => setPaused(false)} title="Paused" hideClose>
        <div className="grid gap-2.5">
          <Button size="lg" full icon={<Play className="h-5 w-5 fill-current" />} onClick={() => setPaused(false)}>Resume</Button>
          <Button size="lg" variant="soft" full icon={<RotateCcw className="h-5 w-5" />} onClick={restart}>Restart game</Button>
          <Button size="lg" variant="danger" full icon={<X className="h-5 w-5" />} onClick={() => { setPaused(false); setConfirmExit(true); }}>Exit game</Button>
        </div>
      </Modal>
      <Modal open={confirmExit} onClose={() => setConfirmExit(false)} title="Leave this game?">
        <p className="mb-4 text-ink2">Your progress in this game will be lost.</p>
        <div className="grid grid-cols-2 gap-2"><Button variant="soft" onClick={() => setConfirmExit(false)}>Keep playing</Button><Button variant="dark" onClick={onExit}>Leave</Button></div>
      </Modal>
    </div>
  );
}
