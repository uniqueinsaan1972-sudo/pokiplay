"use client";
import { supabase } from "@/lib/supabase";

/**
 * Admin sign-in.
 *  • Supabase configured: email + password, then profiles.role must be 'admin' (enforced by RLS on the server).
 *  • Demo Mode: a passcode you create on first visit, stored hashed in this browser.
 *    ⚠ This is a CLIENT-SIDE gate only — fine for a demo/prototype, NOT real security. Real protection requires
 *    Supabase (or another backend) with role checks on every admin read/write.
 */
const PK = "pokiplay.admin.pass", SK = "pokiplay.admin.session";
const enc = async (s: string, salt: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${s}`)))).map((b) => b.toString(16).padStart(2, "0")).join("");

export const usesSupabase = () => !!supabase;
export const hasPasscode = () => !!localStorage.getItem(PK);
export const isAdminSession = () => { try { return sessionStorage.getItem(SK) === "1"; } catch { return false; } };
export const adminSignOut = () => { sessionStorage.removeItem(SK); supabase?.auth.signOut(); };

export async function setPasscode(p: string) {
  const salt = Math.random().toString(36).slice(2);
  localStorage.setItem(PK, JSON.stringify({ salt, hash: await enc(p, salt) }));
  sessionStorage.setItem(SK, "1");
}
export async function verifyPasscode(p: string): Promise<boolean> {
  try {
    const { salt, hash } = JSON.parse(localStorage.getItem(PK) || "{}");
    if (!salt || (await enc(p, salt)) !== hash) return false;
    sessionStorage.setItem(SK, "1"); return true;
  } catch { return false; }
}
export async function adminSignInSupabase(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "Supabase is not configured" };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { ok: false, error: error?.message ?? "Sign-in failed" };
  const { data: prof, error: pErr } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (pErr) { await supabase.auth.signOut(); return { ok: false, error: `Profile lookup failed: ${pErr.message}` }; }
  if (!prof) { await supabase.auth.signOut(); return { ok: false, error: `No profiles row for user ${data.user.id}` }; }
  if (prof.role !== "admin") { await supabase.auth.signOut(); return { ok: false, error: `Role is "${prof.role}", not admin` }; }
  sessionStorage.setItem(SK, "1"); return { ok: true };
}
export const resetPasscode = () => { localStorage.removeItem(PK); sessionStorage.removeItem(SK); };
