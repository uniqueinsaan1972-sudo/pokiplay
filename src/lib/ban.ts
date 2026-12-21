"use client";
import { useEffect, useState } from "react";
import { getActiveBan, userKey } from "@/lib/moderation";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";

/** The suspension shown to a banned player. */
export type ActiveBan = { reason: string; at: number; until: number | null; by: string; caseId: string };
const caseId = (at: number, uid: string) => `BN-${at.toString(36).toUpperCase().slice(-6)}-${uid.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase()}`;

/**
 * Is the signed-in player banned right now?
 *  - Supabase: reads their own row(s) in `bans` (RLS lets a player see only their own), re-checked every 30 s and on focus.
 *  - Demo Mode: reads the admin panel's local data (only works in the same browser).
 */
export function useBan(): ActiveBan | null {
  const { user, ready } = useApp();
  const [ban, setBan] = useState<ActiveBan | null>(null);
  const key = user ? userKey(user.email, user.username) : null;

  useEffect(() => {
    if (!ready) return;
    let stop = false;
    const check = async () => {
      if (supabase) {
        const { data: s } = await supabase.auth.getSession();
        const uid = s.session?.user.id;
        if (!uid) { if (!stop) setBan(null); return; }
        const { data } = await supabase.from("bans").select("reason,issued_at,until,issued_by,lifted_at").eq("user_id", uid).is("lifted_at", null).order("issued_at", { ascending: false }).limit(5);
        const row = (data ?? []).find((r) => !r.until || Date.parse(r.until) > Date.now());
        if (!stop) setBan(row ? { reason: row.reason, at: Date.parse(row.issued_at), until: row.until ? Date.parse(row.until) : null, by: row.issued_by ?? "POKIPLAY Moderation", caseId: caseId(Date.parse(row.issued_at), uid) } : null);
      } else if (key) {
        const b = getActiveBan(key);
        if (!stop) setBan(b ? { reason: b.reason, at: b.at, until: b.until, by: b.by, caseId: caseId(b.at, key) } : null);
      } else if (!stop) setBan(null);
    };
    void check();
    const iv = window.setInterval(check, supabase ? 30_000 : 4_000);
    const vis = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", vis); window.addEventListener("focus", vis);
    const sub = supabase?.auth.onAuthStateChange(() => void check());
    return () => { stop = true; window.clearInterval(iv); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", vis); sub?.data.subscription.unsubscribe(); };
  }, [ready, key]);

  return ban;
}
