"use client";
import { GameIcon } from "@/components/cards/GameIcon";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Check, Copy, Crown, LogOut, Minus, Plus, Share2, UserX, Wifi, WifiOff } from "lucide-react";
import { Button, LinkButton } from "@/components/buttons/Button";
import { Avatar } from "@/components/cards/Avatar";
import { GameArt } from "@/components/cards/GameArt";
import { EmptyState } from "@/components/cards/ui";
import { Modal } from "@/components/modals/Modal";
import { gameById } from "@/config/games";
import { useContent, useEnabledGames } from "@/lib/content";

import { ACCENTS } from "@/config/theme";
import { isOnline, leaveRoom, normalizeCode, saveRoom, usePlayerEvents, usePresence, useRoom } from "@/features/rooms/rooms";
import { inviteLink, makeBot, meAsRoomPlayer } from "@/features/rooms/helpers";
import { useApp } from "@/lib/store";
import { getTabId } from "@/lib/tab";
import { toast } from "@/lib/toast";
import { sfx } from "@/lib/sound";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// PAGE 09 — Multiplayer lobby
export default function Lobby() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(params.code);
  const router = useRouter();
  const GAMES = useEnabledGames();
  const { user, rememberCode } = useApp();
  const { room, loaded, update } = useRoom(code);
  const me = getTabId();
  const [pickGame, setPickGame] = useState(false);
  const [online, setOnline] = useState(true);
  const joined = useRef(false);
  const prevStatus = useRef<string | null>(null);

  const inRoom = !!room?.players.some((p) => p.id === me);
  usePresence(code, update, inRoom);
  usePlayerEvents(room);

  useEffect(() => { const f = () => setOnline(navigator.onLine); f(); addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; }, []);

  // join automatically when arriving via link / refresh
  useEffect(() => {
    if (!loaded || !room || !user || joined.current || inRoom) return;
    joined.current = true;
    if (room.players.length >= room.maxPlayers) { toast("That room is full", "🚫"); router.replace("/room/join"); return; }
    saveRoom({ ...room, players: [...room.players, meAsRoomPlayer(user, room.players.map((p) => p.name))] });
    rememberCode(code);
    window.dispatchEvent(new StorageEvent("storage", { key: "pokiplay.room." + code }));
    update((r) => r);
  }, [loaded, room, user, inRoom, router, update, rememberCode, code]);

  // follow the host into the game
  useEffect(() => {
    if (!room) return;
    if (room.status === "playing" && inRoom) router.replace(`/room/${code}/play`);
    prevStatus.current = room.status;
  }, [room, inRoom, code, router]);

  if (!loaded) return <div className="h-64 skeleton rounded-card" aria-busy />;
  if (!room) return (
    <div className="mx-auto max-w-md"><EmptyState emoji="🫥" title="Room not found" body="This room doesn't exist or was closed by the host.">
      <div className="grid gap-2"><LinkButton href="/room/join" full>Enter another code</LinkButton><LinkButton href="/room/create" variant="soft" full>Create a room</LinkButton></div></EmptyState></div>
  );

  const game = gameById(room.gameId)!;
  const c = ACCENTS[game.color];
  const isHost = room.hostId === me;
  const meP = room.players.find((p) => p.id === me);
  const humans = room.players.filter((p) => !p.isBot);
  const onlinePlayers = room.players.filter(isOnline);
  const allReady = onlinePlayers.every((p) => p.ready || p.id === room.hostId);
  const enough = onlinePlayers.length >= game.min;
  const link = inviteLink(code);

  const start = () => {
    sfx.go();
    update((r) => ({ ...r, status: "playing", runId: (r.runId ?? 0) + 1, live: undefined, result: undefined, players: r.players.filter(isOnline).map((p) => ({ ...p, ready: p.id === r.hostId ? true : p.ready })) }));
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0 max-w-full">
          <p className="text-[13px] font-bold text-ink2">Lobby</p>
          <h1 className="break-words text-[30px] font-extrabold leading-tight md:text-[40px]">{room.name}</h1>
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-extrabold", online ? "bg-[#DDF8E7] text-[#12803F]" : "bg-coral-tint text-[#B8262E]")} role="status">
          {online ? <Wifi className="h-4 w-4" aria-hidden /> : <WifiOff className="h-4 w-4" aria-hidden />}{online ? (isSupabaseConfigured ? "Live" : "Connected · demo sync") : "Reconnecting…"}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
        <div className="space-y-5">
          <div className="glass rounded-[28px] p-5 text-center">
            <p className="text-[12px] font-extrabold tracking-widest text-ink2">ROOM CODE</p>
            <p className="my-1 font-mono text-[42px] font-bold tracking-[0.18em]" aria-label={`Room code ${code.split("").join(" ")}`}>{code}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button variant="soft" icon={<Copy className="h-4 w-4" />} onClick={() => { navigator.clipboard?.writeText(link); toast("Invite link copied", "🔗"); }}>Copy link</Button>
              <Button variant="soft" icon={<Share2 className="h-4 w-4" />} onClick={() => { if (navigator.share) navigator.share({ title: "Join my POKIPLAY room", text: `Join ${room.name} — code ${code}`, url: link }).catch(() => {}); else { navigator.clipboard?.writeText(link); toast("Link copied", "🔗"); } }}>Share</Button>
            </div>
          </div>

          <div className="rounded-[28px] p-3" style={{ background: c.tint }}>
            <GameArt game={game} ratio="16/9" rounded="rounded-[22px]" compact />
            <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-3">
              <div className="min-w-0"><p className="text-[12px] font-bold" style={{ color: c.deep }}>Selected game</p><p className="truncate text-[18px] font-extrabold">{game.title}</p></div>
              {isHost && <Button size="sm" variant="white" onClick={() => setPickGame(true)}>Change</Button>}
            </div>
          </div>

          {isHost && (
            <div className="rounded-card bg-soft p-4">
              <p className="mb-2 flex items-center gap-2 font-extrabold"><Crown className="h-4 w-4" aria-hidden /> Host controls</p>
              {!gameById(room.gameId)?.oneShot && <div className="flex items-center justify-between py-1"><span className="font-bold">Turns per player</span>
                <span className="flex items-center gap-3"><button aria-label="Fewer turns" onClick={() => update((r) => ({ ...r, rounds: Math.max(1, r.rounds - 1) }))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card"><Minus className="h-4 w-4" /></button><span className="w-5 text-center font-mono font-bold">{room.rounds}</span><button aria-label="More turns" onClick={() => update((r) => ({ ...r, rounds: Math.min(5, r.rounds + 1) }))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card"><Plus className="h-4 w-4" /></button></span></div>}
              <Button variant="white" full className="mt-2" icon={<Bot className="h-4 w-4" />} disabled={room.players.length >= room.maxPlayers} onClick={() => update((r) => ({ ...r, players: [...r.players, makeBot(r.players.filter((p) => p.isBot).length)] }))}>Add bot player</Button>
            </div>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-end justify-between"><h2 className="text-[22px] font-extrabold">Players</h2><span className="font-mono text-[15px] font-bold text-ink2">{room.players.length}/{room.maxPlayers}</span></div>
          <ul className="space-y-2.5">
            <AnimatePresence initial={false}>
              {room.players.map((p) => {
                const on = isOnline(p);
                return (
                  <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.85, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className={cn("flex items-center gap-3 rounded-[22px] p-3 ring-1", p.id === me ? "bg-white shadow-card ring-ink/10" : "bg-soft ring-transparent", !on && "opacity-60")}>
                    <Avatar avatar={p.avatar} size={50} online={on} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate font-extrabold">{p.name}{p.id === me && <span className="text-[12px] font-bold text-ink2">(you)</span>}{p.id === room.hostId && <Crown className="h-4 w-4 text-orange" aria-label="Host" />}{p.isBot && <Bot className="h-4 w-4 text-ink2" aria-label="Bot" />}</p>
                      <p className="text-[12.5px] text-ink2">{on ? "Online" : "Disconnected"}</p>
                    </div>
                    {isHost && p.id !== me && (p.isBot ? (
                      <button aria-label={`Remove ${p.name}`} onClick={() => update((r) => ({ ...r, players: r.players.filter((x) => x.id !== p.id) }))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white"><UserX className="h-4 w-4" /></button>
                    ) : (
                      <button onClick={() => { update((r) => ({ ...r, hostId: p.id })); toast(`${p.name} is now host`, "👑"); }} className="rounded-full bg-white px-3 py-1.5 text-[12px] font-extrabold shadow-card active:scale-95">Make host</button>
                    ))}
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-extrabold", p.ready || p.id === room.hostId ? "bg-brand text-ink" : "bg-white text-ink2")}>
                      {(p.ready || p.id === room.hostId) && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}{p.ready || p.id === room.hostId ? "Ready" : "Not ready"}
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {Array.from({ length: Math.max(0, Math.min(room.maxPlayers, 8) - room.players.length) }).slice(0, 3).map((_, i) => (
              <li key={`e${i}`} className="flex items-center gap-3 rounded-[22px] border-2 border-dashed border-line p-3 text-ink2"><span className="grid h-[50px] w-[50px] place-items-center rounded-full bg-soft text-[20px]">＋</span><span className="font-semibold">Waiting for player…</span></li>
            ))}
          </ul>

          <div className="mt-5 space-y-2.5">
            {!isHost && meP && <Button size="lg" full variant={meP.ready ? "soft" : "primary"} onClick={() => { sfx.pop(); update((r) => ({ ...r, players: r.players.map((p) => (p.id === me ? { ...p, ready: !p.ready } : p)) })); }}>{meP.ready ? "Not ready" : "I'm ready"}</Button>}
            {isHost ? (
              <>
                <Button size="lg" full disabled={!enough || !allReady} onClick={start}>Start Game</Button>
                <p className="text-center text-[13.5px] font-semibold text-ink2" role="status">
                  {!enough ? `Waiting for ${game.min - onlinePlayers.length} more player${game.min - onlinePlayers.length > 1 ? "s" : ""}…` : !allReady ? "Waiting for everyone to get ready…" : "Everyone's ready — start whenever you like!"}
                </p>
              </>
            ) : <p className="text-center text-[13.5px] font-semibold text-ink2" role="status">Waiting for the host to start…</p>}
            <Button variant="ghost" full icon={<LogOut className="h-4 w-4" />} onClick={() => { leaveRoom(code); router.push("/home"); }}>Leave room</Button>
            {humans.length === 1 && isHost && <p className="text-center text-[12.5px] text-ink2">Tip: open this link in another tab or device to join as a second player.</p>}
          </div>
        </div>
      </div>

      <Modal open={pickGame} onClose={() => setPickGame(false)} title="Choose a game">
        <ul className="grid gap-2">
          {GAMES.map((g) => (
            <li key={g.id}><button onClick={() => { update((r) => ({ ...r, gameId: g.id, rounds: g.rounds, maxPlayers: Math.min(Math.max(r.maxPlayers, g.min), g.max) })); setPickGame(false); }} className={cn("flex w-full items-center gap-3 rounded-2xl p-2.5 text-left active:scale-[0.98]", g.id === room.gameId ? "bg-brand-tint ring-2 ring-brand" : "bg-soft")}>
              <GameIcon game={g} size={44} className="bg-white" /><span className="flex-1 font-extrabold">{g.title}</span><span className="text-[12.5px] text-ink2">{g.min}–{g.max}</span></button></li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
