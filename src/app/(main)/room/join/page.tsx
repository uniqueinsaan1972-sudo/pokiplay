"use client";
import { GameIcon } from "@/components/cards/GameIcon";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardPaste, Globe2, Users } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Button } from "@/components/buttons/Button";
import { EmptyState } from "@/components/cards/ui";
import { listPublicRooms, loadRoom, normalizeCode, refreshPublicRooms, saveRoom, syncRoom } from "@/features/rooms/rooms";
import { meAsRoomPlayer } from "@/features/rooms/helpers";
import { gameById } from "@/config/games";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Room } from "@/types";

// PAGE 08 — Join room
function JoinRoom() {
  const { user, recentCodes, rememberCode } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [publicRooms, setPublicRooms] = useState<Room[]>([]);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => { const c = sp.get("code"); if (c) setCode(normalizeCode(c)); }, [sp]);
  useEffect(() => { const load = async () => { try { await refreshPublicRooms(); } catch { /* offline */ } setPublicRooms(listPublicRooms()); }; void load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, []);

  const join = (raw = code) => {
    if (loading) return; // ignore double taps / Enter while a join is in progress
    const c = normalizeCode(raw);
    if (c.length < 6) { setError("Room codes have 6 characters."); setShake(true); setTimeout(() => setShake(false), 450); return; }
    setLoading(true); setError("");
    void (async () => {
      try { await syncRoom(c); } catch { /* offline: fall back to this device's rooms */ }
      const room = loadRoom(c);
      const fail = (m: string) => { setError(m); setLoading(false); setShake(true); setTimeout(() => setShake(false), 450); };
      if (!room) return fail("We couldn't find a room with that code. Check it and try again.");
      const already = !!user && room.players.some((p) => p.id === meAsRoomPlayer(user).id); // players can always come back to their own room
      if (room.status !== "lobby" && !already) return fail("That game has already started.");
      if (user && !already && room.players.length >= room.maxPlayers) return fail("That room is full.");
      if (user) {
        const me = meAsRoomPlayer(user, room.players.map((p) => p.name));
        if (!room.players.some((p) => p.id === me.id)) saveRoom({ ...room, players: [...room.players, me] });
      }
      rememberCode(c);
      router.push(`/room/${c}`);
    })();
  };

  const paste = async () => {
    try { const t = normalizeCode(await navigator.clipboard.readText()); if (t) { setCode(t); setError(""); } else setError("Clipboard doesn't contain a room code."); }
    catch { setError("Couldn't read the clipboard. Long-press the box to paste."); ref.current?.focus(); }
  };

  const cells = Array.from({ length: 6 });
  return (
    <div className="mx-auto max-w-md">
      <PageHeading title="Join room" sub="Enter the 6-character code from your host." back />
      <div className="relative" onClick={() => ref.current?.focus()}>
        <div className={cn("flex justify-between gap-2", shake && "animate-shake")} aria-hidden>
          {cells.map((_, i) => (
            <div key={i} className={cn("grid h-16 flex-1 place-items-center rounded-[18px] font-mono text-[28px] font-bold transition", code[i] ? "bg-white shadow-card ring-2 ring-ink" : i === code.length ? "bg-white ring-2 ring-accent" : "bg-surface", error && "ring-2 ring-coral")}>{code[i] ?? ""}</div>
          ))}
        </div>
        <input
          ref={ref} aria-label="Room code" aria-invalid={!!error} autoFocus value={code} inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={12}
          onChange={(e) => { setCode(normalizeCode(e.target.value)); setError(""); }} onKeyDown={(e) => e.key === "Enter" && join()}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">{error}</p>}
      <div className="mt-4 grid gap-3">
        <Button size="lg" full loading={loading} onClick={() => join()} disabled={code.length === 0}>Join</Button>
        <Button variant="soft" full icon={<ClipboardPaste className="h-5 w-5" />} onClick={paste}>Paste code</Button>
      </div>

      {recentCodes.length > 0 && (
        <div className="mt-8"><p className="mb-2 text-[13px] font-bold text-ink2">Recent rooms</p>
          <div className="flex flex-wrap gap-2">{recentCodes.map((c) => <button key={c} onClick={() => { setCode(c); join(c); }} className="rounded-full bg-surface px-4 py-2 font-mono text-[14px] font-bold active:scale-95">{c}</button>)}</div></div>
      )}

      <div className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-[20px] font-extrabold"><Globe2 className="h-5 w-5" aria-hidden /> Public rooms</h2>
        {publicRooms.length === 0 ? (
          <EmptyState emoji="🛋️" title="No public rooms right now" body="Be the first — create one and friends will find it here." />
        ) : (
          <ul className="space-y-2">{publicRooms.map((r) => { const g = gameById(r.gameId)!; return (
            <li key={r.code}><button onClick={() => { setCode(r.code); join(r.code); }} className="flex w-full items-center gap-3 rounded-[20px] bg-soft p-3 text-left transition active:scale-[0.98]">
              <GameIcon game={g} size={48} rounded="rounded-2xl" className="bg-white" />
              <span className="min-w-0 flex-1"><span className="block truncate font-extrabold">{r.name}</span><span className="block text-[13px] text-ink2">{g.title}</span></span>
              <span className="inline-flex items-center gap-1 text-[13px] font-bold"><Users className="h-4 w-4" />{r.players.length}/{r.maxPlayers}</span>
            </button></li>); })}</ul>
        )}
      </div>
    </div>
  );
}

export default function Page() { return <Suspense><JoinRoom /></Suspense>; }
