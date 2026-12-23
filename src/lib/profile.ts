"use client";
import { supabase } from "@/lib/supabase";
import type { AccentKey, AvatarSpec } from "@/types";

/** Public player number shown as 0000001, 0000002 … (admin is 1). */
export const fmtUid = (n?: number | null) => (n ? String(n).padStart(7, "0") : "");

export type ProfileRow = { uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; show_avatar: boolean; progress: Record<string, unknown> | null; verified?: boolean; gift_frames?: string[] | null };

export const toAvatar = (emoji: string | null, color: string | null, url: string | null): AvatarSpec => ({ emoji: emoji ?? "👤", color: ((color === "lime" || !color ? "brand" : color) as AccentKey), ...(url ? { photo: url } : {}) });

export async function sessionUser() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function fetchMyProfile(): Promise<ProfileRow | null> {
  const u = await sessionUser();
  if (!supabase || !u) return null;
  const { data, error } = await supabase.from("profiles").select("uid_num,username,avatar_emoji,avatar_color,avatar_url,show_avatar,progress,verified,gift_frames").eq("id", u.id).maybeSingle();
  if (error || !data) return null;
  return data as ProfileRow;
}

export async function usernameAvailable(name: string): Promise<boolean> {
  if (!supabase) return true;
  const { data, error } = await supabase.rpc("username_available", { p_name: name });
  return error ? true : data !== false; // if the function is missing the sign-up trigger still picks a free name
}

export async function fetchMyTotals(): Promise<{ points: number; games: number; wins: number } | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("my_stats");
  const r = Array.isArray(data) ? data[0] : data;
  if (error || !r) return null;
  return { points: Number(r.points) || 0, games: Number(r.games) || 0, wins: Number(r.wins) || 0 };
}

/** Upload the profile photo (a small data URL) to the "avatars" bucket and return its public link. */
export async function uploadAvatarPhoto(dataUrl: string): Promise<string | null> {
  const u = await sessionUser();
  if (!supabase || !u || !dataUrl.startsWith("data:image/")) return null;
  const blob = await (await fetch(dataUrl)).blob();
  const ext = blob.type.includes("webp") ? "webp" : "jpg";
  const path = `${u.id}/avatar.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, blob, { upsert: true, contentType: blob.type, cacheControl: "3600" });
  if (error) return null;
  return `${supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

export async function saveMyProfile(patch: Partial<{ username: string; avatar_emoji: string; avatar_color: string; avatar_url: string | null; show_avatar: boolean; progress: Record<string, unknown>; last_seen: string }>): Promise<{ ok: boolean; taken?: boolean }> {
  const u = await sessionUser();
  if (!supabase || !u) return { ok: false };
  const { error } = await supabase.from("profiles").update(patch).eq("id", u.id);
  if (error) return { ok: false, taken: error.code === "23505" };
  return { ok: true };
}

/* ---------------- friends (real, by UID or username) ---------------- */
export type PlayerHit = { user_id: string; uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; verified?: boolean; relation?: "none" | "friend" | "incoming" | "outgoing"; status?: "friend" | "incoming" | "outgoing" };

export async function findPlayers(q: string): Promise<PlayerHit[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("find_player", { p_query: q.trim() });
  return error ? null : (data as PlayerHit[]);
}
export async function listFriends(): Promise<PlayerHit[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("my_friends");
  return error ? null : (data as PlayerHit[]);
}
export async function friendRequest(id: string): Promise<string> {
  if (!supabase) return "error";
  const { data, error } = await supabase.rpc("friend_request", { p_target: id });
  return error ? "error" : String(data);
}
export async function friendRespond(from: string, accept: boolean) { if (supabase) await supabase.rpc("friend_respond", { p_from: from, p_accept: accept }); }
export async function friendRemove(other: string) { if (supabase) await supabase.rpc("friend_remove", { p_other: other }); }
