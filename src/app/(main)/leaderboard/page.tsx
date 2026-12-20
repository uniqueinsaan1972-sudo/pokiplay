"use client";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Segmented } from "@/components/cards/ui";
import { LEADERBOARD_SEED } from "@/lib/seed";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { AvatarSpec } from "@/types";

// PAGE 15 — Leaderboards (seeded demo players + your real points)
type Tab = "weekly" | "monthly" | "friends" | "all";
type Row = { id: string; name: string; avatar: AvatarSpec; pts: number; me?: boolean };
const MEDAL = ["🥇", "🥈", "🥉"];
const BADGE = (i: number, pts: number) => (i === 0 ? "Champion" : i < 3 ? "Podium" : pts > 1000 ? "Pro" : "Rising");

export default function Leaderboard() {
  const { user, stats, friends } = useApp();
  const [tab, setTab] = useState<Tab>("weekly");

  const rows: Row[] = useMemo(() => {
    const friendIds = new Set(friends.filter((f) => f.status === "friend").map((f) => f.id));
    const base: Row[] = LEADERBOARD_SEED.filter((p) => tab !== "friends" || friendIds.has(p.id)).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, pts: tab === "weekly" ? p.weekly : tab === "monthly" ? p.monthly : tab === "all" ? p.all : p.weekly }));
    if (user) base.push({ id: "me", name: user.username, avatar: user.avatar, pts: stats.points, me: true });
    return base.sort((a, b) => b.pts - a.pts);
  }, [tab, user, stats.points, friends]);

  const top = rows.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const heights = { 0: "h-28", 1: "h-40", 2: "h-20" } as Record<number, string>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Leaderboard" sub="Points from every game you finish." />
      <Segmented<Tab> value={tab} onChange={setTab} className="mb-6" options={[{ id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" }, { id: "friends", label: "Friends" }, { id: "all", label: "All-time" }]} />

      <div className="mb-6 grid grid-cols-3 items-end gap-2 rounded-[32px] bg-soft px-3 pt-8">
        {order.map((r) => { const rank = rows.indexOf(r); return (
          <motion.div key={r.id + tab} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22, delay: rank * 0.08 }} className="flex flex-col items-center">
            <div className="relative">{rank === 0 && <Crown className="absolute -top-6 left-1/2 h-6 w-6 -translate-x-1/2 text-orange" aria-hidden />}<Avatar avatar={r.avatar} size={rank === 0 ? 76 : 60} ring /></div>
            <p className="mt-2 max-w-full truncate text-[14px] font-extrabold">{r.name}{r.me && " (you)"}</p>
            <p className="font-mono text-[13px] font-bold text-ink2">{r.pts}</p>
            <div className={cn("mt-2 grid w-full place-items-start rounded-t-[22px] pt-3 text-center", heights[rank], rank === 0 ? "bg-accent" : rank === 1 ? "bg-white shadow-card" : "bg-white/70")}><span className="emoji w-full text-[28px]">{MEDAL[rank]}</span></div>
          </motion.div>); })}
      </div>

      <ol className="space-y-2">
        {rows.map((r, i) => (
          <motion.li key={r.id + tab} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} className={cn("flex items-center gap-3 rounded-[22px] p-3", r.me ? "bg-brand-tint ring-2 ring-brand" : "bg-soft")}>
            <span className="w-8 text-center font-mono text-[16px] font-bold" aria-label={`Rank ${i + 1}`}>{i < 3 ? <span className="emoji text-[22px]">{MEDAL[i]}</span> : i + 1}</span>
            <Avatar avatar={r.avatar} size={44} />
            <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{r.name}{r.me && <span className="ml-1 text-[12px] font-bold text-ink2">(you)</span>}</p></div>
            <span className="hidden rounded-full bg-white px-3 py-1 text-[12px] font-extrabold sm:inline">{BADGE(i, r.pts)}</span>
            <span className="font-mono text-[16px] font-bold">{r.pts}</span>
          </motion.li>
        ))}
      </ol>
      {tab === "friends" && rows.length <= 1 && <p className="mt-4 text-center text-ink2">Add friends to compete with them here.</p>}
    </div>
  );
}
