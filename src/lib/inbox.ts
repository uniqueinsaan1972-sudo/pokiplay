"use client";
import { supabase } from "@/lib/supabase";

/**
 * Player feedback + reports. Demo Mode: kept in this browser (so only an admin on the same browser sees it).
 * Supabase: stored in the `inbox` table (SQL at the end of supabase/schema.sql); admins read it in Admin → Inbox.
 */
export type InboxStatus = "new" | "seen" | "resolved";
export type InboxItem = { id: string; kind: "feedback" | "report"; category: string; rating?: number; target?: string; message: string; from: string; at: number; status: InboxStatus };
export type NewInbox = Omit<InboxItem, "id" | "at" | "status">;

const KEY = "pokiplay.inbox.v1", LAST = "pokiplay.inbox.last";
const readLocal = (): InboxItem[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

export async function submitInbox(i: NewInbox): Promise<{ ok: boolean; error?: string }> {
  const msg = i.message.trim();
  if (msg.length < 10 || msg.length > 500) return { ok: false, error: "Please write between 10 and 500 characters." };
  try { // light spam guard: one message every 20 seconds
    const last = Number(sessionStorage.getItem(LAST) || 0);
    if (Date.now() - last < 20_000) return { ok: false, error: "Please wait a few seconds before sending another message." };
  } catch { /* ignore */ }
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const { error } = await supabase.from("inbox").insert({ kind: i.kind, category: i.category, rating: i.rating ?? null, target: i.target ?? null, message: msg, from_name: i.from, from_user: data.session?.user.id ?? null });
    if (error) return { ok: false, error: "We couldn't send that right now. Please try again later." };
  } else {
    const item: InboxItem = { ...i, message: msg, id: Math.random().toString(36).slice(2, 10), at: Date.now(), status: "new" };
    try { localStorage.setItem(KEY, JSON.stringify([item, ...readLocal()].slice(0, 300))); } catch { return { ok: false, error: "Couldn't save on this device." }; }
  }
  try { sessionStorage.setItem(LAST, String(Date.now())); } catch { /* ignore */ }
  return { ok: true };
}

export async function loadInbox(): Promise<InboxItem[]> {
  if (supabase) {
    const { data, error } = await supabase.from("inbox").select("*").order("created_at", { ascending: false }).limit(200);
    if (error || !data) return [];
    return data.map((r) => ({ id: String(r.id), kind: r.kind, category: r.category ?? "", rating: r.rating ?? undefined, target: r.target ?? undefined, message: r.message, from: r.from_name ?? "Player", at: new Date(r.created_at).getTime(), status: r.status ?? "new" }));
  }
  return readLocal();
}

export async function setInboxStatus(id: string, status: InboxStatus): Promise<void> {
  if (supabase) { await supabase.from("inbox").update({ status }).eq("id", id); return; }
  localStorage.setItem(KEY, JSON.stringify(readLocal().map((x) => (x.id === id ? { ...x, status } : x))));
}
