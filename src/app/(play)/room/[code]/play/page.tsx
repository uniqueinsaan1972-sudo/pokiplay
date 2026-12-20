"use client";
import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { GameRunner } from "@/components/games/GameRunner";
import { Avatar } from "@/components/cards/Avatar";
import { Button } from "@/components/buttons/Button";
import { gameById } from "@/config/games";
import { isOnline, leaveRoom, normalizeCode, usePlayerEvents, usePresence, useRoom } from "@/features/rooms/rooms";
import { useApp } from "@/lib/store";
import { getTabId } from "@/lib/tab";
import type { GameResult } from "@/types";

// Room gameplay: host device runs the game, every device records the shared result.
export default function RoomPlay() {
  const { code: raw } = useParams<{ code: string }>();
  const code = normalizeCode(raw);
  const router = useRouter();
  const { recordResult } = useApp();
  const { room, loaded, update } = useRoom(code);
  const me = getTabId();
  const recorded = useRef<number>(-1);
  usePresence(code, update, !!room);
  usePlayerEvents(room);

  useEffect(() => {
    if (!loaded) return;
    if (!room) router.replace("/room/join");
    else if (room.status === "lobby") router.replace(`/room/${code}`);
  }, [loaded, room, code, router]);

  // record result once per run, on every device
  useEffect(() => {
    if (!room || room.status !== "finished" || !room.result || recorded.current === (room.runId ?? 0)) return;
    recorded.current = room.runId ?? 0;
    const r = room.result;
    recordResult({ ...r, players: r.players.map((p) => ({ ...p, isMe: p.id === me })) } as Omit<GameResult, "newAchievements">);
    router.replace("/results");
  }, [room, me, recordResult, router]);

  if (!room || room.status === "lobby") return null;
  const game = gameById(room.gameId)!;
  const isHost = room.hostId === me;

  if (!isHost) {
    const ranking = [...room.players].sort((a, b) => (room.live?.scores[b.id] ?? 0) - (room.live?.scores[a.id] ?? 0));
    const turnP = room.players.find((p) => p.id === room.live?.turnPlayerId);
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-6 safe-top">
        <p className="text-[13px] font-bold text-ink2">Spectating · {game.title}</p>
        <h1 className="mt-1 text-[30px] font-extrabold">Game in progress</h1>
        <p className="mt-1 text-ink2">The host is running this game on their device. Pass-and-play games happen on one screen — watch the live scores here.</p>
        {turnP && <div className="mt-5 flex items-center gap-3 rounded-[22px] bg-brand-tint p-3"><Avatar avatar={turnP.avatar} size={48} /><div><p className="text-[12px] font-bold text-ink2">Round {room.live?.round} · Now playing</p><p className="text-[18px] font-extrabold">{turnP.name}</p></div></div>}
        <ol className="mt-5 space-y-2">{ranking.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-[20px] bg-soft p-3"><span className="w-6 text-center font-mono font-bold">{i + 1}</span><Avatar avatar={p.avatar} size={40} online={isOnline(p)} /><span className="flex-1 font-extrabold">{p.name}</span><span className="font-mono text-[18px] font-bold">{room.live?.scores[p.id] ?? 0}</span></li>))}</ol>
        <Button variant="ghost" className="mt-auto" onClick={() => { leaveRoom(code); router.push("/home"); }}>Leave room</Button>
      </main>
    );
  }

  return (
    <GameRunner
      key={room.runId}
      game={game} players={room.players} rounds={room.rounds}
      onLive={(live) => update((r) => ({ ...r, live }))}
      onExit={() => update((r) => ({ ...r, status: "lobby", live: undefined }))}
      onFinish={(scores, log) => update((r) => ({ ...r, status: "finished", result: { gameId: r.gameId, players: r.players, scores, log, rounds: r.rounds, roomCode: r.code, at: Date.now(), newAchievements: [] } }))}
    />
  );
}
