"use client";
import { useSyncExternalStore } from "react";
import type { AvatarSpec } from "@/types";

/**
 * Users registry + moderation (bans, identity verification) + audit log.
 * Demo Mode: stored in localStorage on this browser (the same browser the app runs in).
 * Production: move these tables to Supabase with RLS (see supabase/schema.sql) — the functions below are the seam.
 */
export type IdentityStatus = "unverified" | "pending" | "verified" | "rejected";
export type Ban = { reason: string; at: number; until: number | null; by: string; liftedAt?: number };
export type AdminUser = {
  id: string; username: string; email: string; avatar: AvatarSpec; joined: number; lastSeen: number;
  country: string; device: string; emailVerified: boolean;
  identity: { status: IdentityStatus; docType?: string; legalName?: string; docLast4?: string; submittedAt?: number; reviewedAt?: number; note?: string };
  status: "active" | "banned";
  ban?: Ban; banHistory: Ban[];
  notes: string; role: "user" | "moderator";
  stats: { played: number; wins: number; points: number; reports: number };
  // real (Supabase) accounts only:
  uid?: number; tick?: boolean; hidden?: boolean; giftFrames?: string[]; weekPoints?: number; days?: number[]; activeDays?: number;
};
export type AuditEntry = { id: string; at: number; admin: string; action: string; target: string; detail: string };

import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";

const UK = "pokiplay.admin.users.v1", AK = "pokiplay.admin.audit.v1";
export const GUEST_EMAIL = "guest@pokiplay.app";
export const userKey = (email: string, username: string) => (email.toLowerCase() === GUEST_EMAIL ? `guest:${username.toLowerCase()}` : email.toLowerCase());

const day = 86400000;
const mk = (i: number, username: string, email: string, emoji: string, color: AvatarSpec["color"], ago: number, o: Partial<AdminUser> = {}): AdminUser => ({
  id: email, username, email, avatar: { emoji, color }, joined: Date.now() - ago * day, lastSeen: Date.now() - (i % 5) * 3600e3 * (i + 1),
  country: ["PK", "US", "GB", "AE", "DE", "IN", "CA", "BR"][i % 8], device: ["iPhone 15 · Safari", "Pixel 8 · Chrome", "Galaxy S23 · Chrome", "iPad · Safari", "Windows · Chrome"][i % 5],
  emailVerified: i % 7 !== 3, identity: { status: "unverified" }, status: "active", banHistory: [], notes: "", role: "user",
  stats: { played: 5 + i * 7, wins: 1 + i * 2, points: 40 + i * 63, reports: 0 }, ...o,
});
const seed = (): AdminUser[] => [
  mk(1, "Maya", "maya@example.com", "🦊", "orange", 62, { identity: { status: "verified", docType: "National ID", legalName: "Maya Khan", docLast4: "4821", submittedAt: Date.now() - 50 * day, reviewedAt: Date.now() - 49 * day } }),
  mk(2, "Zayn", "zayn@example.com", "🐼", "blue", 48, { identity: { status: "verified", docType: "Passport", legalName: "Zayn Malik", docLast4: "7710", submittedAt: Date.now() - 40 * day, reviewedAt: Date.now() - 39 * day } }),
  mk(3, "Luna", "luna@example.com", "🦄", "violet", 40, { identity: { status: "pending", docType: "Driver licence", legalName: "Luna Ortiz", docLast4: "3302", submittedAt: Date.now() - 2 * 3600e3 } }),
  mk(4, "Kai", "kai@example.com", "🐙", "aqua", 33, { identity: { status: "pending", docType: "Passport", legalName: "Kai Tanaka", docLast4: "9054", submittedAt: Date.now() - 9 * 3600e3 } }),
  mk(5, "Ava", "ava@example.com", "🐸", "brand", 27),
  mk(6, "Noor", "noor@example.com", "🐯", "coral", 21, { identity: { status: "pending", docType: "National ID", legalName: "Noor Fatima", docLast4: "1175", submittedAt: Date.now() - 26 * 3600e3 } }),
  mk(7, "Omar", "omar@example.com", "🧢", "blue", 19, { identity: { status: "rejected", docType: "Driver licence", legalName: "O. Hassan", docLast4: "6620", submittedAt: Date.now() - 12 * day, reviewedAt: Date.now() - 11 * day, note: "Photo was blurry — please resubmit." } }),
  mk(8, "ToxicTim", "tim@example.com", "😈", "coral", 15, { status: "banned", stats: { played: 22, wins: 3, points: 140, reports: 9 }, ban: { reason: "Harassment", at: Date.now() - 3 * day, until: null, by: "admin" }, banHistory: [{ reason: "Harassment", at: Date.now() - 3 * day, until: null, by: "admin" }] }),
  mk(9, "SpamBot77", "spam77@example.com", "🤖", "aqua", 9, { status: "banned", emailVerified: false, stats: { played: 1, wins: 0, points: 0, reports: 14 }, ban: { reason: "Spam", at: Date.now() - day, until: Date.now() + 6 * day, by: "admin" }, banHistory: [{ reason: "Spam", at: Date.now() - day, until: Date.now() + 6 * day, by: "admin" }] }),
  mk(10, "Ravi", "ravi@example.com", "👾", "violet", 7, { stats: { played: 31, wins: 12, points: 420, reports: 1 } }),
  mk(11, "Sofia", "sofia@example.com", "🌈", "coral", 4),
  mk(12, "Diego", "diego@example.com", "🦁", "orange", 2, { role: "moderator" }),
  mk(13, "Priya", "priya@example.com", "🌸", "brand", 1),
];

let ucache: AdminUser[] | null = null, acache: AuditEntry[] | null = null;
const ls = new Set<() => void>();
const emit = () => { if (!supabase) ucache = null; acache = null; ls.forEach((l) => l()); }; // with Supabase the loaded users must survive (they come from the server, not localStorage)
function subscribe(l: () => void) {
  ls.add(l);
  const on = (e: StorageEvent) => { if (e.key === UK || e.key === AK) emit(); };
  window.addEventListener("storage", on);
  return () => { ls.delete(l); window.removeEventListener("storage", on); };
}
const EMPTY_U: AdminUser[] = [], EMPTY_A: AuditEntry[] = [];

/* ---------- Supabase mode: real users + bans (profiles + bans tables; see supabase/schema.sql) ---------- */
let remoteLoaded = false, remoteLoading = false;
const remoteAdmins = new Set<string>(); // real admins are shown as "moderator" and never demoted from here
const ts = (v: string | null | undefined) => (v ? Date.parse(v) : 0);

type RpcUser = { user_id: string; uid_num: number | null; username: string; email: string; created_at: string; last_seen: string | null; role: string; verified: boolean; hide_from_board: boolean; gift_frames: string[] | null; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; points: number; games: number; wins: number; week_points: number; active_days: number; days: number[] | null };
export async function refreshRemoteUsers() {
  if (!supabase || remoteLoading) return;
  remoteLoading = true;
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
  const [p, b] = await Promise.all([
    supabase.rpc("admin_users", { p_tz: tz }),
    supabase.from("bans").select("user_id,reason,issued_at,until,issued_by,lifted_at").order("issued_at", { ascending: false }).limit(3000),
  ]);
  remoteLoading = false; remoteLoaded = true;
  if (p.error || !p.data) { toast("Couldn't load users. Run supabase/migration-3.sql in the SQL Editor and sign in as admin.", "⚠️"); ucache = ucache ?? []; emit(); return; }
  const hist = new Map<string, Ban[]>();
  (b.data ?? []).forEach((r) => {
    const ban: Ban = { reason: r.reason, at: ts(r.issued_at), until: r.until ? ts(r.until) : null, by: r.issued_by ?? "admin", liftedAt: r.lifted_at ? ts(r.lifted_at) : undefined };
    hist.set(r.user_id, [...(hist.get(r.user_id) ?? []), ban]);
  });
  ucache = (p.data as RpcUser[]).map((r): AdminUser => {
    const h = hist.get(r.user_id) ?? [];
    const active = h.find((x) => !x.liftedAt && (x.until === null || x.until > Date.now()));
    if (r.role === "admin") remoteAdmins.add(r.user_id);
    return { id: r.user_id, username: r.username, email: r.email ?? "", avatar: { emoji: r.avatar_emoji ?? "😎", color: ((r.avatar_color === "lime" || !r.avatar_color ? "brand" : r.avatar_color) as AvatarSpec["color"]), ...(r.avatar_url ? { photo: r.avatar_url } : {}) },
      joined: ts(r.created_at), lastSeen: ts(r.last_seen) || ts(r.created_at), country: "—", device: "—", emailVerified: true, identity: { status: "unverified" },
      status: active ? "banned" : "active", ban: active, banHistory: h, notes: r.role === "admin" ? "Admin account" : "", role: r.role === "user" ? "user" : "moderator",
      stats: { played: Number(r.games), wins: Number(r.wins), points: Number(r.points), reports: 0 },
      uid: r.uid_num ?? undefined, tick: r.verified, hidden: r.hide_from_board, giftFrames: r.gift_frames ?? [], weekPoints: Number(r.week_points), days: (r.days ?? []).map(Number), activeDays: r.active_days };
  });
  emit();
}

/** Admin-only actions on a real account. Each one calls a protected SQL function, then reloads the list. */
async function rpcAct(fn: string, args: Record<string, unknown>, okMsg: string, audit: [string, string, string]) {
  if (!supabase) { toast("These tools need Supabase", "ℹ️"); return false; }
  const { error } = await supabase.rpc(fn, args);
  if (error) { toast(`Couldn't save: ${error.message}. Run supabase/migration-3.sql if you haven't.`, "⚠️"); return false; }
  logAudit(audit[0], audit[1], audit[2]); toast(okMsg, "✅"); await refreshRemoteUsers(); return true;
}
export const setTick = (u: AdminUser, on: boolean) => rpcAct("admin_set_verified", { p_user: u.id, p_on: on }, on ? `${u.username} got the blue tick` : "Blue tick removed", [on ? "Gave blue tick" : "Removed blue tick", u.id, u.username]);
export const setHidden = (u: AdminUser, on: boolean) => rpcAct("admin_set_hidden", { p_user: u.id, p_on: on }, on ? `${u.username} is hidden from the leaderboard` : `${u.username} is back on the leaderboard`, [on ? "Hid from leaderboard" : "Showed on leaderboard", u.id, u.username]);
export const giftFrame = (u: AdminUser, frame: string, give: boolean) => rpcAct("admin_gift_frame", { p_user: u.id, p_frame: frame, p_give: give }, give ? `Frame gifted to ${u.username}` : "Frame removed", [give ? "Gifted frame" : "Removed frame", u.id, frame]);
export const givePoints = (u: AdminUser, points: number, note = "") => rpcAct("admin_adjust_points", { p_user: u.id, p_points: Math.round(points), p_note: note }, `+${Math.round(points)} points for ${u.username}`, ["Gave points", u.id, `+${Math.round(points)} ${note}`.trim()]);
export const sendNotice = (userId: string | null, title: string, body: string, label = "everyone") => rpcAct("admin_send_notice", { p_user: userId, p_title: title, p_body: body }, `Message sent to ${label}`, ["Sent message", userId ?? "all players", title]);

/** Write a change made in the admin panel to Supabase (ban / lift / role). Other fields stay local to the panel. */
async function pushRemote(old: AdminUser, nu: AdminUser) {
  if (!supabase) return;
  try {
    if (nu.ban && (!old.ban || nu.ban.at !== old.ban.at)) {
      const { error } = await supabase.from("bans").insert({ user_id: nu.id, reason: nu.ban.reason, issued_at: new Date(nu.ban.at).toISOString(), until: nu.ban.until === null ? null : new Date(nu.ban.until).toISOString(), issued_by: nu.ban.by });
      if (error) throw error;
    }
    if (old.status === "banned" && nu.status === "active") {
      const { error } = await supabase.from("bans").update({ lifted_at: new Date().toISOString() }).eq("user_id", nu.id).is("lifted_at", null);
      if (error) throw error;
    }
    if (old.role !== nu.role && !remoteAdmins.has(nu.id)) {
      const { error } = await supabase.from("profiles").update({ role: nu.role }).eq("id", nu.id);
      if (error) throw error;
    }
  } catch { toast("That change couldn't be saved to Supabase", "⚠️"); void refreshRemoteUsers(); }
}

export function loadUsers(): AdminUser[] {
  if (typeof window === "undefined") return EMPTY_U;
  if (supabase) { if (!remoteLoaded && !remoteLoading) void refreshRemoteUsers(); return ucache ?? EMPTY_U; }
  if (ucache) return ucache;
  try {
    const raw = localStorage.getItem(UK);
    if (!raw) { localStorage.setItem(UK, JSON.stringify(seed())); }
    ucache = JSON.parse(localStorage.getItem(UK) || "[]");
  } catch { ucache = []; }
  return ucache!;
}
const saveUsers = (u: AdminUser[]) => { if (supabase) { ucache = u; emit(); return; } localStorage.setItem(UK, JSON.stringify(u)); emit(); };
export const useUsers = () => useSyncExternalStore(subscribe, loadUsers, () => EMPTY_U);

export function loadAudit(): AuditEntry[] {
  if (typeof window === "undefined") return EMPTY_A;
  if (acache) return acache;
  try { acache = JSON.parse(localStorage.getItem(AK) || "[]"); } catch { acache = []; }
  return acache!;
}
export const useAudit = () => useSyncExternalStore(subscribe, loadAudit, () => EMPTY_A);
export function logAudit(action: string, target: string, detail = "", admin = "admin") {
  const e: AuditEntry = { id: Math.random().toString(36).slice(2, 9), at: Date.now(), admin, action, target, detail };
  localStorage.setItem(AK, JSON.stringify([e, ...loadAudit()].slice(0, 500))); emit();
  if (supabase) void supabase.auth.getSession().then(({ data }) => supabase!.from("audit_log").insert({ admin_id: data.session?.user.id ?? null, action, target, detail })); // server-side trail (best effort)
}
export function clearAudit() { localStorage.removeItem(AK); emit(); }

const patchUser = (id: string, fn: (u: AdminUser) => AdminUser) => {
  if (supabase) {
    const old = loadUsers().find((u) => u.id === id); if (!old) return;
    const nu = fn(old); saveUsers(loadUsers().map((u) => (u.id === id ? nu : u))); void pushRemote(old, nu); return;
  }
  saveUsers(loadUsers().map((u) => (u.id === id ? fn(u) : u)));
};

/** Called by the app when someone signs up / logs in so they appear in the admin panel. */
export function upsertFromApp(p: { email: string; username: string; avatar: AvatarSpec; emailVerified?: boolean }) {
  if (supabase) return; // real users come from the profiles table
  const id = userKey(p.email, p.username);
  const users = loadUsers();
  const ex = users.find((u) => u.id === id);
  if (ex) { patchUser(id, (u) => ({ ...u, username: p.username, avatar: p.avatar, lastSeen: Date.now(), emailVerified: p.emailVerified ?? u.emailVerified })); return; }
  saveUsers([{ id, username: p.username, email: p.email, avatar: p.avatar, joined: Date.now(), lastSeen: Date.now(), country: "—", device: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 40) : "—",
    emailVerified: p.emailVerified ?? false, identity: { status: "unverified" }, status: "active", banHistory: [], notes: "", role: "user", stats: { played: 0, wins: 0, points: 0, reports: 0 } }, ...users]);
}
export function syncStats(id: string, stats: { played: number; wins: number; points: number }) { if (supabase) return; patchUser(id, (u) => ({ ...u, stats: { ...u.stats, ...stats }, lastSeen: Date.now() })); }

/** Active ban for this account, auto-lifting expired temporary bans. */
export function getActiveBan(id: string): Ban | null {
  const u = loadUsers().find((x) => x.id === id);
  if (!u || u.status !== "banned" || !u.ban) return null;
  if (u.ban.until !== null && u.ban.until < Date.now()) {
    patchUser(id, (x) => ({ ...x, status: "active", ban: undefined, banHistory: x.banHistory.map((b) => (b.at === u.ban!.at ? { ...b, liftedAt: Date.now() } : b)) }));
    return null;
  }
  return u.ban;
}
export const banText = (b: Ban) => `Reason: ${b.reason}. ${b.until === null ? "This ban is permanent." : `Ban ends ${new Date(b.until).toLocaleString()}.`}`;

export function banUser(id: string, reason: string, days: number | null, admin = "admin") {
  const ban: Ban = { reason, at: Date.now(), until: days === null ? null : Date.now() + days * day, by: admin };
  patchUser(id, (u) => ({ ...u, status: "banned", ban, banHistory: [ban, ...u.banHistory] }));
  logAudit("Banned user", id, `${reason} · ${days === null ? "permanent" : days + " day(s)"}`, admin);
}
export function unbanUser(id: string, admin = "admin") {
  patchUser(id, (u) => ({ ...u, status: "active", ban: undefined, banHistory: u.banHistory.map((b, i) => (i === 0 && !b.liftedAt ? { ...b, liftedAt: Date.now() } : b)) }));
  logAudit("Lifted ban", id, "", admin);
}
export function setIdentity(id: string, status: IdentityStatus, note = "", admin = "admin") {
  patchUser(id, (u) => ({ ...u, identity: { ...u.identity, status, note: note || undefined, reviewedAt: Date.now() } }));
  logAudit(status === "verified" ? "Approved identity" : status === "rejected" ? "Rejected identity" : "Reset identity", id, note, admin);
}
export function submitIdentity(id: string, d: { docType: string; legalName: string; docLast4: string }) {
  if (supabase) return; // not offered with Supabase: identity details must not live in the public profiles table
  patchUser(id, (u) => ({ ...u, identity: { status: "pending", ...d, submittedAt: Date.now() } }));
}
export const getUser = (id: string) => loadUsers().find((u) => u.id === id);
export function setNotes(id: string, notes: string) { patchUser(id, (u) => ({ ...u, notes })); }
export function setRole(id: string, role: AdminUser["role"], admin = "admin") { patchUser(id, (u) => ({ ...u, role })); logAudit("Changed role", id, role, admin); }
export function setEmailVerified(id: string, v: boolean, admin = "admin") { patchUser(id, (u) => ({ ...u, emailVerified: v })); logAudit(v ? "Marked email verified" : "Marked email unverified", id, "", admin); }
export function deleteUser(id: string, admin = "admin") { if (supabase) { toast("Delete accounts in the Supabase dashboard (Authentication → Users)", "ℹ️"); return; } saveUsers(loadUsers().filter((u) => u.id !== id)); logAudit("Deleted user", id, "", admin); }
export function resetModerationData() { localStorage.removeItem(UK); localStorage.removeItem(AK); emit(); }
