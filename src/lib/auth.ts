"use client";
import { supabase } from "@/lib/supabase";
import { usernameAvailable } from "@/lib/profile";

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
export type AuthResult = { ok: true; username: string; verified: boolean; authId?: string } | { ok: false; error: string };

/** Creates the account and signs the player straight in: no email code, no extra step. */
export async function signUp(email: string, username: string, password: string): Promise<AuthResult> {
  email = email.trim().toLowerCase();
  if (supabase) {
    if (!(await usernameAvailable(username))) return { ok: false, error: "That username is already taken. Try another one." };
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username } } });
    if (error) return { ok: false, error: /already registered/i.test(error.message) ? "An account with this email already exists. Log in instead." : error.message };
    let user = data.session?.user;
    if (!user) { // "Confirm email" is still ON in Supabase: try to sign in anyway
      const s = await supabase.auth.signInWithPassword({ email, password });
      if (s.error) return { ok: false, error: "Your account was created, but Supabase still wants an email confirmation. Turn off Authentication → Providers → Email → Confirm email, then log in." };
      user = s.data.user;
    }
    return { ok: true, username, verified: true, authId: user?.id };
  }
  const list = read();
  if (list.some((a) => a.email === email)) return { ok: false, error: "An account with this email already exists." };
  list.push({ email, username, hash: await sha(password), verified: true });
  write(list);
  return { ok: true, username, verified: true };
}

/** Ask the browser to remember the password (Chrome/Android/Edge). Other browsers show their own prompt from the form. */
export async function offerSavePassword(id: string, password: string, name?: string) {
  try {
    const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name?: string }) => Credential }).PasswordCredential;
    if (PC && navigator.credentials?.store) await navigator.credentials.store(new PC({ id, password, name }));
  } catch { /* not supported */ }
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  email = email.trim().toLowerCase();
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true, username: (data.user.user_metadata?.username as string) || email.split("@")[0], verified: true, authId: data.user.id };
  }
  const acc = read().find((a) => a.email === email.toLowerCase());
  if (!acc || acc.hash !== (await sha(password))) return { ok: false, error: "Email or password is incorrect." };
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
