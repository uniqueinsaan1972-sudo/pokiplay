"use client";
import { supabase } from "@/lib/supabase";
import { banText, getActiveBan } from "@/lib/moderation";

// Demo Mode keeps accounts in localStorage (SHA-256 hashed). With Supabase env vars set,
// the same functions call supabase.auth instead.
type Account = { email: string; username: string; hash: string; verified: boolean };
const KEY = "pokiplay.accounts";

const read = (): Account[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};
const write = (a: Account[]) => localStorage.setItem(KEY, JSON.stringify(a));

async function sha(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pokiplay:" + s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const DEMO_CODE = "123456";
export type AuthResult = { ok: true; username: string; verified: boolean } | { ok: false; error: string };

export async function signUp(email: string, username: string, password: string): Promise<AuthResult> {
  if (supabase) {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { username } } });
    return error ? { ok: false, error: error.message } : { ok: true, username, verified: false };
  }
  const list = read();
  if (list.some((a) => a.email === email.toLowerCase())) return { ok: false, error: "An account with this email already exists." };
  list.push({ email: email.toLowerCase(), username, hash: await sha(password), verified: false });
  write(list);
  return { ok: true, username, verified: false };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, username: (data.user.user_metadata?.username as string) || email.split("@")[0], verified: !!data.user.email_confirmed_at };
  }
  const acc = read().find((a) => a.email === email.toLowerCase());
  if (!acc || acc.hash !== (await sha(password))) return { ok: false, error: "Email or password is incorrect." };
  const ban = getActiveBan(acc.email);
  if (ban) return { ok: false, error: `This account is suspended. ${banText(ban)}` };
  return { ok: true, username: acc.username, verified: acc.verified };
}

export async function sendReset(email: string): Promise<{ ok: boolean; error?: string }> {
  if (supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  return { ok: true };
}

export async function verifyEmail(email: string, code: string): Promise<{ ok: boolean; error?: string }> {
  if (supabase) {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "signup" });
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  if (code !== DEMO_CODE) return { ok: false, error: "That code isn't right. Try again." };
  write(read().map((a) => (a.email === email.toLowerCase() ? { ...a, verified: true } : a)));
  return { ok: true };
}
