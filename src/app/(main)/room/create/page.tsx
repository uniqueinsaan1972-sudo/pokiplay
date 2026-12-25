"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Minus, Plus, Share2 } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Button } from "@/components/buttons/Button";
import { Field, Segmented, Toggle, inputCls } from "@/components/cards/ui";
import { GameArt } from "@/components/cards/GameArt";
import { Confetti } from "@/components/animations/Confetti";
import { gameById } from "@/config/games";
import { useContent, useEnabledGames } from "@/lib/content";

import { ACCENTS } from "@/config/theme";
import { useApp } from "@/lib/store";
import { genCode, saveRoom } from "@/features/rooms/rooms";
import { inviteLink, meAsRoomPlayer } from "@/features/rooms/helpers";
import { getTabId } from "@/lib/tab";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { Room } from "@/types";

// PAGE 07 — Create room
function CreateRoom() {
  const { user } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const GAMES = useEnabledGames();
  const asked = gameById(sp.get("game") ?? "");
  const initial = (asked && GAMES.includes(asked) ? asked : undefined) ?? GAMES[12] ?? GAMES[0];
  const [name, setName] = useState(`${user?.username ?? "My"}'s room`);
  const [gameId, setGameId] = useState(initial.id);
  const [limit, setLimit] = useState(Math.min(4, initial.max));
  const [vis, setVis] = useState<"private" | "public">("private");
  const [rounds, setRounds] = useState(initial.rounds);
  const [bots, setBots] = useState(false);
  const [created, setCreated] = useState<Room | null>(null);
  const game = gameById(gameId)!;

  const pickGame = (id: string) => { const g = gameById(id)!; setGameId(id); setLimit((l) => Math.min(Math.max(l, g.min), g.max)); setRounds(g.rounds); };

  const create = () => {
    if (!user) { toast("Please log in to create a room", "🔒"); router.push("/auth/login"); return; }
    const code = genCode();
    const me = { ...meAsRoomPlayer(user), ready: true };
    const room: Room = { code, name: name.trim() || "Game room", gameId, maxPlayers: limit, isPublic: vis === "public", hostId: getTabId(), status: "lobby", rounds, players: [me], createdAt: Date.now() };
    saveRoom(room);
    if (bots) { import("@/features/rooms/helpers").then(({ makeBot }) => { room.players.push(makeBot(0)); saveRoom(room); }); }
    setCreated(room);
  };

  if (created) {
    const link = inviteLink(created.code);
    return (
      <div className="mx-auto grid max-w-md place-items-center text-center">
        <Confetti />
        <motion.div initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mb-4 grid h-20 w-20 place-items-center rounded-full bg-accent"><Check className="h-10 w-10" strokeWidth={3} /></motion.div>
        <h1 className="text-[34px] font-extrabold">Room created!</h1>
        <p className="mt-1 text-ink2">Share this code so friends can join.</p>
        <div className="glass mt-6 w-full rounded-[28px] p-6">
          <p className="text-[12px] font-extrabold tracking-widest text-ink2">ROOM CODE</p>
          <p className="my-2 font-mono text-[44px] font-bold tracking-[0.18em]" aria-label={`Room code ${created.code.split("").join(" ")}`}>{created.code}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="soft" icon={<Copy className="h-4 w-4" />} onClick={() => { navigator.clipboard?.writeText(link); toast("Invite link copied", "🔗"); }}>Copy link</Button>
            <Button variant="soft" icon={<Share2 className="h-4 w-4" />} onClick={() => { if (navigator.share) navigator.share({ title: "Join my POKIPLAY room", text: `Code ${created.code}`, url: link }).catch(() => {}); else { navigator.clipboard?.writeText(link); toast("Link copied", "🔗"); } }}>Share</Button>
          </div>
        </div>
        <Button size="lg" full className="mt-5" onClick={() => router.push(`/room/${created.code}`)}>Go to lobby</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Create room" sub="Set it up in a few taps." back />
      <div className="space-y-7">
        <Field label="Room name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={28} /></Field>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-bold text-ink2">Select game</legend>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0" role="radiogroup" aria-label="Game">
            {GAMES.map((g) => (
              <button key={g.id} role="radio" aria-checked={gameId === g.id} onClick={() => pickGame(g.id)} className={cn("w-[120px] shrink-0 rounded-[22px] p-1.5 text-left transition active:scale-95 md:w-auto", gameId === g.id ? "bg-ink shadow-lift" : "bg-soft")}>
                <GameArt game={g} ratio="1/1" compact rounded="rounded-[17px]" />
                <p className={cn("truncate px-1.5 pb-1 pt-2 text-[13px] font-extrabold", gameId === g.id ? "text-white" : "text-ink")}>{g.title.replace(" Challenge", "")}</p>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-card bg-soft p-4">
            <p className="font-extrabold">Player limit</p><p className="text-[13px] text-ink2">{game.title}: {game.min}–{game.max}</p>
            <div className="mt-3 flex items-center justify-between">
              <button aria-label="Fewer players" disabled={limit <= game.min} onClick={() => setLimit(limit - 1)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90 disabled:opacity-40"><Minus className="h-5 w-5" /></button>
              <span className="font-mono text-[34px] font-bold">{limit}</span>
              <button aria-label="More players" disabled={limit >= game.max} onClick={() => setLimit(limit + 1)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90 disabled:opacity-40"><Plus className="h-5 w-5" /></button>
            </div>
          </div>
          <div className="rounded-card bg-soft p-4">
            <p className="mb-3 font-extrabold">Visibility</p>
            <Segmented value={vis} onChange={setVis} options={[{ id: "private", label: "🔒 Private" }, { id: "public", label: "🌍 Public" }]} className="bg-white" />
            <p className="mt-2 text-[13px] text-ink2">{vis === "private" ? "Only people with the code can join." : "Listed in Join Room for anyone to find."}</p>
          </div>
        </div>

        <div className="rounded-card bg-soft p-4">
          <p className="mb-3 font-extrabold">Host settings</p>
          {!gameById(gameId)?.oneShot && <div className="flex items-center justify-between py-1.5"><div><p className="font-bold">Turns per player</p><p className="text-[13px] text-ink2">How long the game runs</p></div>
            <div className="flex items-center gap-3"><button aria-label="Fewer turns" onClick={() => setRounds(Math.max(1, rounds - 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card"><Minus className="h-4 w-4" /></button><span className="w-5 text-center font-mono text-[18px] font-bold">{rounds}</span><button aria-label="More turns" onClick={() => setRounds(Math.min(5, rounds + 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card"><Plus className="h-4 w-4" /></button></div>
          </div>}
          <div className="flex items-center justify-between py-1.5"><div><p className="font-bold">Add a bot player</p><p className="text-[13px] text-ink2">Handy for testing solo</p></div><Toggle checked={bots} onChange={setBots} label="Add a bot player" /></div>
        </div>

        <div className="sticky bottom-24 z-10 md:static"><Button size="lg" full onClick={create} style={{ background: ACCENTS[game.color].solid, color: ACCENTS[game.color].ink }}>Create Room</Button></div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense><AnimatePresence mode="wait"><CreateRoom /></AnimatePresence></Suspense>;
}
