"use client";
import { useEffect } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { GameRunner } from "@/components/games/GameRunner";
import { gameById } from "@/config/games";
import { useContent } from "@/lib/content";
import { useApp } from "@/lib/store";

// Pass-and-play session on one device
export default function PlayLocal() {
  const { gameId } = useParams<{ gameId: string }>();
  const game = gameById(gameId);
  const { session, recordResult } = useApp();
  const router = useRouter();
  const off = useContent().disabledGames.includes(gameId);
  useEffect(() => { if (off) router.replace(`/games/${gameId}`); }, [off, gameId, router]);
  const valid = !!session && session.gameId === gameId;

  useEffect(() => { if (!valid && game) router.replace(`/games/${gameId}`); }, [valid, game, gameId, router]);
  if (!game) notFound();
  if (!valid || !session) return null;

  return (
    <GameRunner
      key={session.players.map((p) => p.id).join()}
      game={game} players={session.players} rounds={session.rounds}
      onExit={() => router.replace(`/games/${gameId}`)}
      onFinish={(scores, log) => {
        recordResult({ gameId, players: session.players, scores, log, rounds: session.rounds, at: Date.now() });
        router.replace("/results");
      }}
    />
  );
}
