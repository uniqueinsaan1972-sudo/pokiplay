"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import { toAvatar } from "@/lib/profile";
import type { AvatarSpec, Stats } from "@/types";

export type Period = "daily" | "weekly" | "monthly" | "all";
export type BoardRow = { id: string; name: string; avatar: AvatarSpec; pts: number; me?: boolean; played?: number; uid?: number | null; verified?: boolean };

/* ---------- local day ledger: points earned per day (never decreases) ---------- */
const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Add points earned now to today's bucket. Negative values are ignored so points can never go down. */
export function addDaily(daily: Record<string, number> | undefined, pts: number, at = new Date()): Record<string, number> {
  const d = { ...(daily ?? {}) };
  if (pts > 0) d[dayKey(at)] = (d[dayKey(at)] ?? 0) + pts;
  return d;
}

/** Sum of the ledger for one period. Week starts on Monday, month on the 1st (device local time). */
export function localPeriodPoints(stats: Pick<Stats, "points" | "daily">, period: Period, now = new Date()): number {
  if (period === "all") return stats.points;
  const daily = stats.daily ?? {};
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "weekly") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "monthly") start.setDate(1);
  const from = dayKey(start), to = dayKey(now);
  return Object.entries(daily).reduce((n, [k, v]) => (k >= from && k <= to ? n + v : n), 0);
}

/* ---------- Supabase (shared, real) ---------- */
type RemoteRow = { user_id: string; uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; points: number; games: number; verified?: boolean };
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };

export type RemoteBoard = { rows: RemoteRow[]; uid: string | null } | { error: "setup" | "net" };
export async function fetchRemoteBoard(period: Period): Promise<RemoteBoard | null> {
  if (!supabase) return null;
  const [{ data: sess }, res] = await Promise.all([supabase.auth.getSession(), supabase.rpc("leaderboard_top", { p_period: period, p_tz: tz(), p_limit: 100 })]);
  if (res.error || !res.data) {
    const m = `${res.error?.code ?? ""} ${res.error?.message ?? ""}`;
    return { error: /PGRST202|42883|42703|does not exist|schema cache|Could not find/i.test(m) ? "setup" : "net" };
  }
  return { rows: res.data as RemoteRow[], uid: sess.session?.user.id ?? null };
}

/** Save one finished game (or badge bonus) to the shared leaderboard. Best effort: the local ledger is the fallback. */
export async function pushScore(gameId: string, score: number, rank: number, players: number) {
  if (!supabase || score <= 0) return;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return; // guests have no account, so they stay off the shared board
  await supabase.from("results").insert({ user_id: uid, game_id: gameId, score: Math.round(score), rank, players });
}

/* ---------- hook ---------- */
export type BoardState = { rows: BoardRow[]; loading: boolean; shared: boolean; error: false | "setup" | "net"; myRank: number };

export function useLeaderboard(period: Period): BoardState {
  const { user, stats } = useApp();
  const [remote, setRemote] = useState<{ rows: RemoteRow[]; uid: string | null } | null>(null);
  const [state, setState] = useState<"idle" | "loading" | false | "setup" | "net">(supabase ? "loading" : "idle");
  const myPts = localPeriodPoints(stats, period);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const load = async () => {
      const r = await fetchRemoteBoard(period);
      if (!alive) return;
      if (r && "rows" in r) { setRemote(r); setState("idle"); } else if (r) setState(r.error);
    };
    setState((s) => (remote || s === "setup" ? s : "loading"));
    void load();
    const t = setInterval(load, 30000); // keep it fresh while the page is open
    return () => { alive = false; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, stats.played]);

  const rows = useMemo<BoardRow[]>(() => {
    if (supabase) {
      const base = (remote?.rows ?? []).map<BoardRow>((r) => ({ id: r.user_id, uid: r.uid_num, name: r.username, avatar: toAvatar(r.avatar_emoji, r.avatar_color, r.avatar_url), pts: Number(r.points), played: Number(r.games), verified: r.verified, me: r.user_id === remote?.uid }));
      // Show my own latest number immediately (the server answer can be a few seconds behind); never lower than the server's.
      if (user && remote?.uid) {
        const i = base.findIndex((r) => r.me);
        if (i >= 0) base[i] = { ...base[i], pts: Math.max(base[i].pts, myPts), avatar: user.avatar, name: user.username, uid: user.uid ?? base[i].uid, verified: user.tick ?? base[i].verified };
        else if (myPts > 0) base.push({ id: remote.uid, uid: user.uid, name: user.username, avatar: user.avatar, pts: myPts, me: true });
      }
      return base.filter((r) => r.pts > 0 || r.me).sort((a, b) => b.pts - a.pts);
    }
    // Demo Mode: no shared server, so the only real player is you on this device.
    return user ? [{ id: "me", uid: user.uid, name: user.username, avatar: user.avatar, pts: myPts, me: true, played: stats.played }] : [];
  }, [remote, user, myPts, stats.played]);

  return { rows, loading: state === "loading", shared: !!supabase, error: state === "setup" || state === "net" ? state : false, myRank: rows.findIndex((r) => r.me) + 1 };
}
