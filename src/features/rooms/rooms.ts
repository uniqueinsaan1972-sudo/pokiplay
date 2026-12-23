"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Room, RoomPlayer } from "@/types";
import { getTabId } from "@/lib/tab";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";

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
function writeLocal(room: Room) { try { localStorage.setItem(PREFIX + room.code, JSON.stringify(room)); } catch { /* quota */ } }
/** Save on this device and (when Supabase is on) share with every other device. */
export function saveRoom(room: Room) {
  const cur = loadRoom(room.code);
  writeLocal(cur ? stampRoom(cur, room) : room); // stamping keeps the newest host change winning when devices sync
  pushSoon(room.code);
}
export function deleteRoom(code: string) {
  try { localStorage.removeItem(PREFIX + code); } catch { /* noop */ }
  if (supabase) void supabase.from("live_rooms").upsert({ code, data: { code, closed: true }, is_public: false, status: "finished", updated_at: new Date().toISOString() });
}

/* ---------------- online rooms: mirror to the live_rooms table so other phones can find and join ---------------- */
const hostSig = (r: Room) => JSON.stringify([r.name, r.gameId, r.maxPlayers, r.isPublic, r.hostId, r.status, r.rounds, r.live, r.result, r.runId, r.players.filter((p) => p.isBot)]);

/** Stamp a change: remember who was removed and when the host-side settings changed. */
export function stampRoom(cur: Room, next: Room): Room {
  const gone = { ...(cur.gone ?? {}), ...(next.gone ?? {}) };
  const still = new Set(next.players.map((p) => p.id));
  cur.players.forEach((p) => { if (!still.has(p.id)) gone[p.id] = Date.now(); });
  const changed = hostSig(cur) !== hostSig(next);
  return { ...next, gone, rev: changed ? Date.now() : (next.rev ?? cur.rev ?? 0) };
}

/** Combine two copies of the same room: newest host settings win; each human player's own entry wins (freshest heartbeat). */
export function mergeRooms(a: Room | null, b: Room | null): Room | null {
  if (!a) return b; if (!b) return a;
  const [base] = (b.rev ?? 0) >= (a.rev ?? 0) ? [b] : [a];
  const gone: Record<string, number> = { ...(a.gone ?? {}) };
  Object.entries(b.gone ?? {}).forEach(([k, v]) => { gone[k] = Math.max(gone[k] ?? 0, v); });
  const map = new Map<string, RoomPlayer>();
  for (const src of [a, b]) for (const p of src.players) {
    if (p.isBot) continue;
    if (gone[p.id] && p.joinedAt <= gone[p.id]) continue;
    const cur = map.get(p.id);
    if (!cur || p.lastSeen > cur.lastSeen) map.set(p.id, p);
  }
  const bots = base.players.filter((p) => p.isBot && !(gone[p.id] && p.joinedAt <= gone[p.id]));
  const players = [...map.values(), ...bots].sort((x, y) => x.joinedAt - y.joinedAt);
  return { ...base, players, gone, rev: Math.max(a.rev ?? 0, b.rev ?? 0) };
}

type Remote = (Room & { closed?: undefined }) | { code: string; closed: true };
async function fetchRemote(code: string): Promise<Remote | null> {
  if (!supabase) return null;
  const { data } = await supabase.from("live_rooms").select("data").eq("code", code).maybeSingle();
  return (data?.data as Remote | undefined) ?? null;
}

/** Download the room, merge it with our copy, save what changed both ways. Returns true if this device's copy changed. */
export async function syncRoom(code: string): Promise<boolean> {
  if (!supabase) return false;
  const local = loadRoom(code);
  const remote = await fetchRemote(code);
  if (remote && "closed" in remote && remote.closed) {
    if (local) { try { localStorage.removeItem(PREFIX + code); } catch { /* noop */ } return true; }
    return false;
  }
  const r = (remote as Room | null) && Array.isArray((remote as Room).players) ? (remote as Room) : null;
  const merged = mergeRooms(local, r);
  if (!merged) return false;
  const mJson = JSON.stringify(merged);
  let changedLocal = false;
  if (mJson !== JSON.stringify(local)) { writeLocal(merged); changedLocal = true; }
  if (mJson !== JSON.stringify(r)) {
    await supabase.from("live_rooms").upsert({ code, data: merged, is_public: merged.isPublic, status: merged.status, updated_at: new Date().toISOString() });
  }
  return changedLocal;
}

const timers: Record<string, number> = {};
function pushSoon(code: string) {
  if (!supabase || typeof window === "undefined") return;
  window.clearTimeout(timers[code]);
  timers[code] = window.setTimeout(() => { void syncRoom(code); }, 250);
}

/** Open public lobbies from every device (copied into this device's list). */
export async function refreshPublicRooms() {
  if (!supabase) return;
  const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { data } = await supabase.from("live_rooms").select("data").eq("is_public", true).eq("status", "lobby").gt("updated_at", since).limit(30);
  (data ?? []).forEach((row) => {
    const r = row.data as Room;
    if (r && Array.isArray(r.players) && !("closed" in r)) { const m = mergeRooms(loadRoom(r.code), r); if (m) writeLocal(m); }
  });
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
    setRoom(loadRoom(code));
    const on = (e: StorageEvent) => {
      if (e.key !== PREFIX + code) return;
      try { setRoom(e.newValue ? (JSON.parse(e.newValue) as Room) : null); } catch { /* ignore a corrupt write */ }
    };
    window.addEventListener("storage", on);
    // online: pull other devices' changes every 2 seconds
    let alive = true;
    const tick = async () => { try { if (await syncRoom(code) && alive) setRoom(loadRoom(code)); } catch { /* offline: try again next time */ } };
    let t: number | undefined;
    if (supabase) { void tick().then(() => alive && setLoaded(true)); t = window.setInterval(tick, 2000); } else setLoaded(true);
    return () => { alive = false; window.removeEventListener("storage", on); if (t) window.clearInterval(t); };
  }, [code]);

  const update = useCallback((fn: (r: Room) => Room | null) => {
    const cur = loadRoom(code);
    if (!cur) return;
    const next = fn(cur);
    if (next === null) { deleteRoom(code); setRoom(null); return; }
    saveRoom(next); setRoom(loadRoom(code));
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
