"use client";
import { supabase } from "@/lib/supabase";
import { submitInbox } from "@/lib/inbox";

/** Block / unblock / delete-chat / report. Needs supabase/migration-4.sql for the server-side parts. */
export type Blocked = { user_id: string; uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null };
type R = { ok: boolean; error?: string };
const NEEDS = "Please ask the admin to run supabase/migration-4.sql once.";

async function rpc(name: string, args: Record<string, unknown>): Promise<R> {
  if (!supabase) return { ok: false, error: "Not available in Demo Mode" };
  const { error } = await supabase.rpc(name, args);
  return error ? { ok: false, error: /function|schema cache|does not exist/i.test(error.message) ? NEEDS : "Something went wrong. Try again." } : { ok: true };
}
export const blockUser = (id: string) => rpc("block_user", { p_other: id });
export const unblockUser = (id: string) => rpc("unblock_user", { p_other: id });
export const clearChat = (id: string) => rpc("clear_chat", { p_other: id });
export async function listBlocks(): Promise<Blocked[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("my_blocks");
  return error ? null : (data as Blocked[]);
}
export const REPORT_REASONS = ["Harassment or bullying", "Spam or scam", "Inappropriate content", "Cheating or hacking", "Fake account", "Something else"] as const;
export async function reportPlayer(username: string, from: string, reason: string, details: string): Promise<R> {
  const message = details.trim() ? `${reason} — ${details.trim()}` : `${reason} (no extra details)`;
  return submitInbox({ kind: "report", category: "Player", target: username, message: message.slice(0, 500), from });
}
