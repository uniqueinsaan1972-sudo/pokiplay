"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";

export type ChatItem = { other_id: string; uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; verified: boolean; last_seen: string | null; last_body: string | null; last_at: string | null; last_from_me: boolean | null; unread: number };
export type Msg = { id: number; from_id: string; to_id: string; body: string; created_at: string; read_at: string | null; sending?: boolean; failed?: boolean };

export const isOnline = (lastSeen: string | null | undefined) => !!lastSeen && Date.now() - Date.parse(lastSeen) < 3 * 60 * 1000;

export async function chatList(): Promise<ChatItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("chat_list");
  return error ? null : (data as ChatItem[]).map((r) => ({ ...r, unread: Number(r.unread) }));
}
export async function chatThread(other: string): Promise<Msg[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("chat_thread", { p_other: other, p_after: 0 });
  return error ? null : (data as Msg[]);
}
export async function chatSend(to: string, body: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false };
  const { error } = await supabase.rpc("send_message", { p_to: to, p_body: body });
  return error ? { ok: false, error: /not friends/.test(error.message) ? "You can only message friends." : /slow down/.test(error.message) ? "Slow down a little." : /banned/.test(error.message) ? "Your account is suspended." : error.message } : { ok: true };
}
export async function chatMarkRead(other: string) { if (supabase) await supabase.rpc("chat_mark_read", { p_other: other }); }
export async function chatUnread(): Promise<number> {
  if (!supabase) return 0;
  const { data, error } = await supabase.rpc("chat_unread_total");
  return error ? 0 : Number(data) || 0;
}

/** Number of unread messages (checked every 15 s while the app is open). */
export function useUnreadChats(): number {
  const { user, ready } = useApp();
  const [n, setN] = useState(0);
  const real = !!supabase && ready && !!user && user.email !== "guest@pokiplay.app";
  useEffect(() => {
    if (!real) { setN(0); return; }
    let alive = true;
    const tick = async () => { if (document.visibilityState === "visible") { const v = await chatUnread(); if (alive) setN(v); } };
    void tick(); const t = window.setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => { alive = false; window.clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [real]);
  return n;
}
