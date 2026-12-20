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
};
export type AuditEntry = { id: string; at: number; admin: string; action: string; target: string; detail: string };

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
const emit = () => { ucache = null; acache = null; ls.forEach((l) => l()); };
function subscribe(l: () => void) {
  ls.add(l);
  const on = (e: StorageEvent) => { if (e.key === UK || e.key === AK) emit(); };
  window.addEventListener("storage", on);
  return () => { ls.delete(l); window.removeEventListener("storage", on); };
}
const EMPTY_U: AdminUser[] = [], EMPTY_A: AuditEntry[] = [];

export function loadUsers(): AdminUser[] {
  if (typeof window === "undefined") return EMPTY_U;
  if (ucache) return ucache;
  try {
    const raw = localStorage.getItem(UK);
    if (!raw) { localStorage.setItem(UK, JSON.stringify(seed())); }
    ucache = JSON.parse(localStorage.getItem(UK) || "[]");
  } catch { ucache = []; }
  return ucache!;
}
const saveUsers = (u: AdminUser[]) => { localStorage.setItem(UK, JSON.stringify(u)); emit(); };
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
}
export function clearAudit() { localStorage.removeItem(AK); emit(); }

const patchUser = (id: string, fn: (u: AdminUser) => AdminUser) => saveUsers(loadUsers().map((u) => (u.id === id ? fn(u) : u)));

/** Called by the app when someone signs up / logs in so they appear in the admin panel. */
export function upsertFromApp(p: { email: string; username: string; avatar: AvatarSpec; emailVerified?: boolean }) {
  const id = userKey(p.email, p.username);
  const users = loadUsers();
  const ex = users.find((u) => u.id === id);
  if (ex) { patchUser(id, (u) => ({ ...u, username: p.username, avatar: p.avatar, lastSeen: Date.now(), emailVerified: p.emailVerified ?? u.emailVerified })); return; }
  saveUsers([{ id, username: p.username, email: p.email, avatar: p.avatar, joined: Date.now(), lastSeen: Date.now(), country: "—", device: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 40) : "—",
    emailVerified: p.emailVerified ?? false, identity: { status: "unverified" }, status: "active", banHistory: [], notes: "", role: "user", stats: { played: 0, wins: 0, points: 0, reports: 0 } }, ...users]);
}
export function syncStats(id: string, stats: { played: number; wins: number; points: number }) { patchUser(id, (u) => ({ ...u, stats: { ...u.stats, ...stats }, lastSeen: Date.now() })); }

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
  patchUser(id, (u) => ({ ...u, identity: { status: "pending", ...d, submittedAt: Date.now() } }));
}
export const getUser = (id: string) => loadUsers().find((u) => u.id === id);
export function setNotes(id: string, notes: string) { patchUser(id, (u) => ({ ...u, notes })); }
export function setRole(id: string, role: AdminUser["role"], admin = "admin") { patchUser(id, (u) => ({ ...u, role })); logAudit("Changed role", id, role, admin); }
export function setEmailVerified(id: string, v: boolean, admin = "admin") { patchUser(id, (u) => ({ ...u, emailVerified: v })); logAudit(v ? "Marked email verified" : "Marked email unverified", id, "", admin); }
export function deleteUser(id: string, admin = "admin") { saveUsers(loadUsers().filter((u) => u.id !== id)); logAudit("Deleted user", id, "", admin); }
export function resetModerationData() { localStorage.removeItem(UK); localStorage.removeItem(AK); emit(); }
