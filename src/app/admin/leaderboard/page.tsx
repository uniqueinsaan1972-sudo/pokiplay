"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, EyeOff, Eye, Plus, Search } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { Tick } from "@/components/cards/Tick";
import { Button } from "@/components/buttons/Button";
import { supabase } from "@/lib/supabase";
import { fmtUid, toAvatar } from "@/lib/profile";
import { givePoints, refreshRemoteUsers, setHidden, useUsers } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge, PageTitle, smallInput } from "@/features/admin/ui";

type Period = "daily" | "weekly" | "monthly" | "all";
type Row = { user_id: string; uid_num: number | null; username: string; avatar_emoji: string | null; avatar_color: string | null; avatar_url: string | null; verified: boolean; hidden: boolean; points: number; games: number };
const TABS: [Period, string][] = [["daily", "Today"], ["weekly", "This week"], ["monthly", "This month"], ["all", "All-time"]];
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };

/** Admin view of the real leaderboard: remove (hide) players, give points, move someone to #1 by player ID. */
export default function AdminLeaderboard() {
  const users = useUsers();
  const [period, setPeriod] = useState<Period>("all");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc("admin_board", { p_period: period, p_tz: tz(), p_limit: 200 });
    if (error) { setErr(true); return; }
    setErr(false); setRows(data as Row[]);
  }, [period]);
  useEffect(() => { void load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const visibleTop = useMemo(() => Math.max(0, ...(rows ?? []).filter((r) => !r.hidden).map((r) => Number(r.points))), [rows]);
  const act = async (fn: () => Promise<boolean>) => { setBusy(true); await fn(); await load(); setBusy(false); };
  const asUser = (id: string) => users.find((u) => u.id === id);

  const found = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^#/, "");
    if (!t) return [];
    return users.filter((u) => `${u.username} ${u.uid ?? ""} ${u.uid ? fmtUid(u.uid) : ""}`.toLowerCase().includes(t)).slice(0, 6);
  }, [q, users]);
  const pointsOf = (id: string) => Number(rows?.find((r) => r.user_id === id)?.points ?? 0);
  const makeFirst = (id: string, name: string) => {
    const u = asUser(id); if (!u) return;
    const need = visibleTop - pointsOf(id) + 1;
    if (need <= 0) { toast(`${name} is already #1`, "👑"); return; }
    if (confirm(`Give ${name} +${need} points so they become #1 on this board?`)) void act(() => givePoints(u, need, "moved to #1"));
  };
  const addPoints = (id: string) => { const u = asUser(id); if (!u) return; const n = Number(prompt(`Points to give ${u.username}:`, "100")); if (n > 0) void act(() => givePoints(u, n, "admin")); };

  if (!supabase) return <div><PageTitle title="Leaderboard" sub="Connect Supabase to manage the real leaderboard." /></div>;
  return (
    <div>
      <PageTitle title="Leaderboard" sub="See who is on top, remove players from the board, or move someone up by their player ID." />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">{TABS.map(([id, l]) => <button key={id} onClick={() => { setRows(null); setPeriod(id); }} aria-pressed={period === id} className={cn("shrink-0 rounded-full px-4 py-2 text-[14px] font-bold", period === id ? "bg-ink text-white" : "bg-white text-ink2 ring-1 ring-line")}>{l}</button>)}</div>

      <div className="mb-5 rounded-[24px] border border-line bg-white p-4 shadow-card">
        <p className="mb-2 font-extrabold">Find a player</p>
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" aria-hidden /><input className={cn(smallInput, "pl-10")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Player ID (like 0000007) or username" aria-label="Find a player" /></div>
        {found.length > 0 && <ul className="mt-3 divide-y divide-line">{found.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <Avatar avatar={u.avatar} size={40} />
            <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-extrabold"><span className="truncate">{u.username}</span>{u.tick && <Tick />}</span><span className="font-mono text-[12.5px] text-ink2">#{fmtUid(u.uid)} · {pointsOf(u.id)} pts here</span></span>
            <Button size="sm" variant="soft" disabled={busy} icon={<Plus className="h-4 w-4" />} onClick={() => addPoints(u.id)}>Points</Button>
            <Button size="sm" variant="dark" disabled={busy} icon={<Crown className="h-4 w-4" />} onClick={() => makeFirst(u.id, u.username)}>Make #1</Button>
            <Button size="sm" variant="soft" disabled={busy} onClick={() => act(() => setHidden(u, !u.hidden))}>{u.hidden ? "Show" : "Hide"}</Button>
          </li>))}</ul>}
        {q.trim() && found.length === 0 && <p className="mt-3 text-[14px] text-ink2">No player with that ID or name.</p>}
      </div>

      {err && <p className="mb-4 rounded-2xl bg-coral-tint p-3 text-[13.5px] font-bold text-[#B8262E]">Couldn't load. Run <span className="font-mono">supabase/migration-3.sql</span> in the Supabase SQL Editor and make sure you're signed in as admin.</p>}
      <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-card">
        {rows === null ? <p className="p-10 text-center text-ink2">Loading…</p> : rows.length === 0 ? <p className="p-10 text-center text-ink2">No points in this period yet.</p> : (
          <ul className="divide-y divide-line">{rows.map((r, i) => (
            <li key={r.user_id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", r.hidden && "bg-soft/70")}>
              <span className="w-8 text-center font-mono text-[15px] font-bold">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</span>
              <Avatar avatar={toAvatar(r.avatar_emoji, r.avatar_color, r.avatar_url)} size={42} />
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-extrabold"><span className="truncate">{r.username}</span>{r.verified && <Tick />}{r.hidden && <Badge tone="coral"><EyeOff className="h-3 w-3" aria-hidden />Hidden</Badge>}</span><span className="font-mono text-[12.5px] text-ink2">#{fmtUid(r.uid_num)} · {r.games} games</span></span>
              <span className="text-right font-mono text-[17px] font-bold leading-tight">{r.points}<span className="block font-sans text-[11px] font-bold text-ink2">pts</span></span>
              <span className="flex gap-1.5">
                <Button size="sm" variant="soft" disabled={busy} onClick={() => addPoints(r.user_id)} aria-label={`Give points to ${r.username}`} icon={<Plus className="h-4 w-4" />}>Pts</Button>
                {i > 0 && !r.hidden && <Button size="sm" variant="soft" disabled={busy} onClick={() => makeFirst(r.user_id, r.username)} aria-label={`Make ${r.username} number 1`} icon={<Crown className="h-4 w-4" />}>#1</Button>}
                <Button size="sm" variant={r.hidden ? "dark" : "soft"} disabled={busy} onClick={() => { const u = asUser(r.user_id); if (u) void act(() => setHidden(u, !r.hidden)); }} aria-label={r.hidden ? "Show on leaderboard" : "Remove from leaderboard"} icon={r.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}>{r.hidden ? "Show" : "Remove"}</Button>
              </span>
            </li>))}</ul>)}
      </div>
      <p className="mt-3 text-[13px] text-ink2">“Remove” hides a player from every leaderboard (their points are kept). Players with 0 points are never listed.</p>
      <button className="mt-2 text-[13px] font-bold text-ink2 underline" onClick={() => void refreshRemoteUsers()}>Refresh player list</button>
    </div>
  );
}
