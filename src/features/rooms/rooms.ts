"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Room, RoomPlayer } from "@/types";
import { getTabId } from "@/lib/tab";
import { toast } from "@/lib/toast";

/**
 * Room layer. Demo Mode: rooms live in localStorage and sync live across tabs/windows via the
 * `storage` event. The same interface (load/save/subscribe) is what you'd back with
 * Supabase Realtime — see supabase/schema.sql and README.
 */
const PREFIX = "pokiplay.room.";
export const ONLINE_MS = 15000;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const genCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

export function loadRoom(code: string): Room | null {
  try { const r = localStorage.getItem(PREFIX + code); return r ? (JSON.parse(r) as Room) : null; } catch { return null; }
}
export function saveRoom(room: Room) {
  try { localStorage.setItem(PREFIX + room.code, JSON.stringify(room)); } catch { /* quota */ }
}
export function deleteRoom(code: string) {
  try { localStorage.removeItem(PREFIX + code); } catch { /* noop */ }
}
const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
export function listPublicRooms(): Room[] {
  const out: Room[] = [];
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX)) keys.push(k); }
    for (const k of keys) {
      try { // one corrupt entry must not hide every room
        const r = JSON.parse(localStorage.getItem(k) || "null") as Room | null;
        if (!r || !Array.isArray(r.players)) { localStorage.removeItem(k); continue; }
        const lastSeen = Math.max(0, ...r.players.map((p) => p.lastSeen || 0));
        if (Date.now() - lastSeen > ROOM_TTL_MS) { localStorage.removeItem(k); continue; } // expire abandoned rooms
        if (r.isPublic && r.status === "lobby" && r.players.some((p) => Date.now() - p.lastSeen < 30000)) out.push(r);
      } catch { try { localStorage.removeItem(k); } catch { /* noop */ } }
    }
  } catch { /* noop */ }
  return out;
}

export const isOnline = (p: RoomPlayer) => p.isBot || Date.now() - p.lastSeen < ONLINE_MS;

export function useRoom(code: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setRoom(loadRoom(code)); setLoaded(true);
    const on = (e: StorageEvent) => {
      if (e.key !== PREFIX + code) return;
      try { setRoom(e.newValue ? (JSON.parse(e.newValue) as Room) : null); } catch { /* ignore a corrupt write */ }
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, [code]);

  const update = useCallback((fn: (r: Room) => Room | null) => {
    const cur = loadRoom(code);
    if (!cur) return;
    const next = fn(cur);
    if (next === null) { deleteRoom(code); setRoom(null); return; }
    saveRoom(next); setRoom(next);
  }, [code]);

  return { room, loaded, update };
}

/** Heartbeat + stale-host takeover. Returns nothing; mount it on lobby and play screens. */
export function usePresence(code: string, update: (fn: (r: Room) => Room | null) => void, enabled: boolean) {
  const me = getTabId();
  useEffect(() => {
    if (!enabled) return;
    const beat = () => update((r) => {
      let players = r.players.map((p) => (p.id === me ? { ...p, lastSeen: Date.now() } : p));
      let hostId = r.hostId;
      const host = players.find((p) => p.id === hostId);
      if (!host || !isOnline(host)) {
        const heir = players.filter((p) => !p.isBot && isOnline(p)).sort((a, b) => a.joinedAt - b.joinedAt)[0];
        if (heir && heir.id === me) { hostId = me; toast("You're now the host", "👑"); }
      }
      players = players.map((p) => ({ ...p }));
      return { ...r, players, hostId };
    });
    beat();
    const t = setInterval(beat, 4000);
    return () => clearInterval(t);
  }, [code, enabled, me, update]);
}

/** Toast when players join/leave. */
export function usePlayerEvents(room: Room | null) {
  const prev = useRef<Map<string, string> | null>(null);
  const me = getTabId();
  useEffect(() => {
    if (!room) return;
    const cur = new Map(room.players.map((p) => [p.id, p.name]));
    if (prev.current) {
      cur.forEach((name, id) => { if (!prev.current!.has(id) && id !== me) toast(`${name} joined`, "👋"); });
      prev.current.forEach((name, id) => { if (!cur.has(id) && id !== me) toast(`${name} left`, "🚪"); });
    }
    prev.current = cur;
  }, [room, me]);
}

export function leaveRoom(code: string) {
  const me = getTabId();
  const r = loadRoom(code);
  if (!r) return;
  const players = r.players.filter((p) => p.id !== me);
  if (!players.some((p) => !p.isBot)) { deleteRoom(code); return; }
  let hostId = r.hostId;
  if (hostId === me) hostId = (players.find((p) => !p.isBot) ?? players[0]).id;
  saveRoom({ ...r, players, hostId });
}
