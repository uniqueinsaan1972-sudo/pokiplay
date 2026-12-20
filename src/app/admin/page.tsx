"use client";
import React, { useMemo } from "react";
import Link from "next/link";
import { Ban, BadgeCheck, Gamepad2, SlidersHorizontal, Users } from "lucide-react";
import { GAMES } from "@/config/games";
import { Avatar } from "@/components/cards/Avatar";
import { readOverrides, useContent } from "@/lib/content";
import { useAudit, useUsers } from "@/lib/moderation";
import { timeAgo } from "@/lib/utils";
import { Badge, Card, PageTitle, Stat } from "@/features/admin/ui";

export default function Dashboard() {
  const users = useUsers(); const audit = useAudit(); const c = useContent();
  const banned = users.filter((u) => u.status === "banned"); const pending = users.filter((u) => u.identity.status === "pending");
  const verified = users.filter((u) => u.identity.status === "verified");
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i)); const t = d.getTime(); return { label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }), n: users.filter((u) => u.joined >= t && u.joined < t + 86400000).length }; }), [users]);
  const max = Math.max(1, ...days.map((d) => d.n));
  const custom = Object.keys(readOverrides()).length;
  const flagged = users.filter((u) => u.status === "active" && u.stats.reports >= 3);
  return (
    <div>
      <PageTitle title="Dashboard" sub="A quick look at your players and your game data." />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Players" value={users.length} sub={`${users.filter((u) => u.lastSeen > Date.now() - 864e5).length} active in 24h`} tone="blue" icon={<Users className="h-5 w-5" />} />
        <Stat label="Banned" value={banned.length} sub="Currently suspended" tone="coral" icon={<Ban className="h-5 w-5" />} />
        <Stat label="Identity" value={`${verified.length}`} sub={`${pending.length} waiting for review`} tone="brand" icon={<BadgeCheck className="h-5 w-5" />} />
        <Stat label="Live games" value={`${GAMES.length - c.disabledGames.length}/${GAMES.length}`} sub={`${custom} custom content list${custom === 1 ? "" : "s"}`} tone="violet" icon={<Gamepad2 className="h-5 w-5" />} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="New players · last 14 days" className="lg:col-span-2">
          <svg viewBox="0 0 420 150" className="h-44 w-full" role="img" aria-label="Signups per day for the last 14 days">
            {days.map((d, i) => { const h = (d.n / max) * 100; return (<g key={i}><rect x={i * 30 + 6} y={118 - h} width="20" height={Math.max(h, 2)} rx="6" fill={d.n ? "#17D4C0" : "#E9EBEF"} /><text x={i * 30 + 16} y={113 - h} textAnchor="middle" fontSize="10" fontWeight="700" fill="#17191D">{d.n || ""}</text>{i % 3 === 0 && <text x={i * 30 + 16} y="138" textAnchor="middle" fontSize="9" fill="#777E89">{d.label}</text>}</g>); })}
          </svg>
        </Card>
        <Card title="Needs attention">
          <ul className="space-y-2 text-[14px]">
            <li><Link href="/admin/identity" className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3 font-bold hover:bg-surface">Identity reviews<Badge tone={pending.length ? "orange" : "gray"}>{pending.length}</Badge></Link></li>
            <li><Link href="/admin/users" className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3 font-bold hover:bg-surface">Players with 3+ reports<Badge tone={flagged.length ? "coral" : "gray"}>{flagged.length}</Badge></Link></li>
            <li><Link href="/admin/content" className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3 font-bold hover:bg-surface"><span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" aria-hidden />Edit game content</span><span aria-hidden>→</span></Link></li>
          </ul>
          {flagged.length > 0 && <ul className="mt-3 space-y-2">{flagged.map((u) => <li key={u.id} className="flex items-center gap-2 text-[13.5px]"><Avatar avatar={u.avatar} size={28} /><b className="truncate">{u.username}</b><span className="ml-auto text-ink2">{u.stats.reports} reports</span></li>)}</ul>}
        </Card>
      </div>
      <Card title="Recent admin activity" className="mt-5" action={<Link href="/admin/audit" className="text-[13.5px] font-bold text-ink2 hover:text-ink">View all</Link>}>
        {audit.length === 0 ? <p className="py-4 text-ink2">No activity yet. Bans, identity reviews and content edits will show up here.</p> :
          <ul className="divide-y divide-line">{audit.slice(0, 6).map((a) => <li key={a.id} className="flex flex-wrap items-center gap-x-3 py-2.5 text-[14px]"><b>{a.action}</b><span className="truncate text-ink2">{a.target}{a.detail ? ` · ${a.detail}` : ""}</span><span className="ml-auto text-[12.5px] text-ink2">{timeAgo(a.at)}</span></li>)}</ul>}
      </Card>
    </div>
  );
}
