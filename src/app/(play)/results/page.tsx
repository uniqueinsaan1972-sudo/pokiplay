"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Crown, DoorOpen, Gamepad2, RotateCcw } from "lucide-react";
import { Confetti } from "@/components/animations/Confetti";
import { Avatar } from "@/components/cards/Avatar";
import { Button } from "@/components/buttons/Button";
import { AnimatedNumber } from "@/components/cards/ui";
import { ACHIEVEMENTS } from "@/config/achievements";
import { gameById } from "@/config/games";
import { ACCENTS } from "@/config/theme";
import { useApp } from "@/lib/store";
import { loadRoom, saveRoom, useRoom } from "@/features/rooms/rooms";
import { getTabId } from "@/lib/tab";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

// PAGE 11 — Results
export default function Results() {
  const { lastResult: r, startSession } = useApp();
  const router = useRouter();
  const code = r?.roomCode ?? "";
  const { room, update } = useRoom(code || "NONE00");

  useEffect(() => { if (!r) router.replace("/home"); else sfx.win(); }, [r, router]);
  useEffect(() => { if (code && room?.status === "playing") router.replace(`/room/${code}/play`); }, [code, room?.status, router]);
  if (!r) return null;

  const game = gameById(r.gameId)!;
  const c = ACCENTS[game.color];
  const ranking = [...r.players].sort((a, b) => (r.scores[b.id] ?? 0) - (r.scores[a.id] ?? 0));
  const topScore = r.scores[ranking[0].id] ?? 0;
  const winners = ranking.filter((p) => (r.scores[p.id] ?? 0) === topScore);
  const me = r.players.find((p) => p.isMe);
  const iWon = !!me && winners.some((w) => w.id === me.id) && (topScore > 0 || r.players.length === 1);
  const isTie = winners.length > 1 && topScore > 0;
  const isHost = !!room && room.hostId === getTabId();

  const rounds = Array.from({ length: r.rounds }, (_, i) => i + 1);
  const pts = (round: number, id: string) => r.log.filter((l) => l.round === round && l.playerId === id).reduce((s, l) => s + l.pts, 0);

  const again = () => {
    if (code) {
      if (!room || !isHost) return;
      update((x) => ({ ...x, status: "playing", runId: (x.runId ?? 0) + 1, live: undefined, result: undefined }));
      router.replace(`/room/${code}/play`);
    } else {
      startSession({ gameId: r.gameId, players: r.players, rounds: r.rounds });
      router.replace(`/play/${r.gameId}`);
    }
  };
  const backToRoom = () => {
    if (code && isHost) { const cur = loadRoom(code); if (cur) saveRoom({ ...cur, status: "lobby", live: undefined, players: cur.players.map((p) => (p.id === cur.hostId || p.isBot ? p : { ...p, ready: false })) }); }
    router.replace(`/room/${code}`);
  };

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 pb-10 pt-6 safe-top" style={{ background: `linear-gradient(180deg, ${c.tint} 0%, #fff 360px)` }}>
      {(iWon || isTie || r.players.length === 1) && <Confetti />}
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <p className="text-[14px] font-extrabold text-ink2">{game.title}</p>
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 12, delay: 0.1 }} className="relative mx-auto mt-3 w-fit">
          <Crown className="absolute -top-8 left-1/2 h-9 w-9 -translate-x-1/2 text-orange drop-shadow" aria-hidden />
          <Avatar avatar={winners[0].avatar} size={128} ring />
        </motion.div>
        <h1 className="mt-4 text-[36px] font-extrabold leading-tight">{isTie ? "It's a tie!" : r.players.length === 1 ? "Nice run!" : `${winners[0].name} wins!`}</h1>
        <p className="mt-1 text-[16px] text-ink2">{isTie ? winners.map((w) => w.name).join(" & ") + ` share ${topScore} pts` : iWon ? "That's you. Take a bow. 🙇" : "Great game — rematch?"}</p>
      </motion.section>

      <section className="mt-7" aria-labelledby="rk"><h2 id="rk" className="mb-3 text-[22px] font-extrabold">Ranking</h2>
        <ol className="space-y-2">{ranking.map((p, i) => (
          <motion.li key={p.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.07 }} className={cn("flex items-center gap-3 rounded-[22px] p-3", i === 0 ? "bg-white shadow-lift ring-2" : "bg-white/80 shadow-card")} style={i === 0 ? { ["--tw-ring-color" as string]: c.solid } : undefined}>
            <span className="w-8 text-center text-[22px] emoji">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
            <Avatar avatar={p.avatar} size={46} />
            <span className="min-w-0 flex-1 truncate font-extrabold">{p.name}{p.isMe && <span className="ml-1 text-[12px] font-bold text-ink2">(you)</span>}</span>
            <AnimatedNumber value={r.scores[p.id] ?? 0} className="font-mono text-[22px] font-bold" />
          </motion.li>))}</ol>
      </section>

      <section className="mt-7" aria-labelledby="rs"><h2 id="rs" className="mb-3 text-[22px] font-extrabold">Round summary</h2>
        <div className="overflow-x-auto rounded-[22px] bg-white shadow-card">
          <table className="w-full min-w-[320px] text-left text-[14px]">
            <thead><tr className="text-ink2"><th className="p-3 font-bold">Player</th>{rounds.map((n) => <th key={n} className="p-3 text-center font-mono font-bold">R{n}</th>)}<th className="p-3 text-right font-bold">Total</th></tr></thead>
            <tbody>{ranking.map((p) => <tr key={p.id} className="border-t border-line"><td className="p-3 font-extrabold">{p.name}</td>{rounds.map((n) => <td key={n} className="p-3 text-center font-mono">{pts(n, p.id)}</td>)}<td className="p-3 text-right font-mono font-bold">{r.scores[p.id] ?? 0}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      {r.newAchievements.length > 0 && (
        <section className="mt-7" aria-labelledby="ac"><h2 id="ac" className="mb-3 text-[22px] font-extrabold">New achievements</h2>
          <ul className="grid gap-2">{r.newAchievements.map((id) => { const a = ACHIEVEMENTS.find((x) => x.id === id)!; return (
            <motion.li key={id} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.5 }} className="flex items-center gap-3 rounded-[22px] bg-brand-tint p-3.5"><span className="emoji text-[34px]">{a.emoji}</span><div><p className="font-extrabold">{a.title}</p><p className="text-[13px] text-ink2">{a.desc}</p></div></motion.li>); })}</ul></section>
      )}

      <div className="mt-8 grid gap-2.5">
        {(!code || isHost) ? <Button size="lg" full icon={<RotateCcw className="h-5 w-5" />} onClick={again}>Play again</Button> : <p className="rounded-2xl bg-soft p-3 text-center text-[14px] font-semibold text-ink2">The host can start another round.</p>}
        {code && <Button size="lg" variant="soft" full icon={<DoorOpen className="h-5 w-5" />} onClick={backToRoom}>Return to room</Button>}
        <Button size="lg" variant="soft" full icon={<Gamepad2 className="h-5 w-5" />} onClick={() => router.push("/games")}>Choose another game</Button>
        <Button variant="ghost" full onClick={() => router.push("/home")}>Home</Button>
      </div>
    </main>
  );
}
