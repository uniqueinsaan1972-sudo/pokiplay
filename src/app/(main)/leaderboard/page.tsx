"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Segmented, Skeleton } from "@/components/cards/ui";
import { TIERS, type BadgeDef } from "@/config/badges";
import { bestFrameForGames } from "@/config/frames";
import { useEquippedBadge, useEquippedFrame } from "@/lib/progress";
import { useLeaderboard, type Period } from "@/lib/leaderboard";
import { GUEST_EMAIL } from "@/lib/moderation";
import { fmtUid } from "@/lib/profile";
import { Tick } from "@/components/cards/Tick";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

// PAGE 15 — Leaderboards: real players only. Shared across devices with Supabase; in Demo Mode it only has this device's player.
const SUB: Record<Period, string> = {
  daily: "Points you earn today. Resets at midnight.",
  weekly: "Points since Monday. Resets every week.",
  monthly: "Points this calendar month.",
  all: "Every point you have ever earned.",
};
// podium / top-3 look
const TOP = [
  { medal: "🥇", block: "linear-gradient(180deg,#FFE680 0%,#F2B705 100%)", row: "linear-gradient(90deg,#FFF6CC 0%,#fff 70%)", edge: "#F2B705" },
  { medal: "🥈", block: "linear-gradient(180deg,#F7F9FB 0%,#B9C2CE 100%)", row: "linear-gradient(90deg,#EEF1F5 0%,#fff 70%)", edge: "#B9C2CE" },
  { medal: "🥉", block: "linear-gradient(180deg,#F4BE88 0%,#CD7F32 100%)", row: "linear-gradient(90deg,#FFEBD9 0%,#fff 70%)", edge: "#CD7F32" },
];

function BadgeChip({ badge }: { badge: BadgeDef | null }) {
  if (!badge) return null;
  const t = TIERS[badge.tier];
  return <span className="hidden items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-extrabold text-ink sm:inline-flex" style={{ background: `linear-gradient(90deg, ${t.a}, ${t.b}55)` }}><span className="emoji">{badge.symbol}</span>{badge.name}</span>;
}

export default function Leaderboard() {
  const { user } = useApp();
  const myBadge = useEquippedBadge();
  const myFrame = useEquippedFrame();
  const [tab, setTab] = useState<Period>("weekly");
  const { rows: raw, loading, shared, error, myRank } = useLeaderboard(tab);
  const isGuest = user?.email === GUEST_EMAIL;
  // others get the frame their games earn them; yours is the one you equipped
  const rows = raw.map((r) => ({ ...r, frame: r.me ? myFrame : r.played ? bestFrameForGames(r.played)?.id ?? null : null, badge: r.me ? myBadge : null }));

  const top = rows.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const heights = { 0: "h-24 sm:h-28", 1: "h-32 sm:h-40", 2: "h-16 sm:h-20" } as Record<number, string>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Leaderboard" sub={SUB[tab]} right={myRank > 0 ? <span className="rounded-full bg-brand-tint px-3.5 py-2 text-[13px] font-extrabold">You're #{myRank}</span> : undefined} />
      <Segmented<Period> value={tab} onChange={setTab} className="mb-4" options={[{ id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" }, { id: "all", label: "All-time" }]} />

      {!shared && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Demo Mode: this board only shows real players on this device. Connect Supabase to compete with everyone.</p>}
      {shared && isGuest && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Guests aren't ranked. Create a free account to appear here and keep your points on every device.</p>}
      {shared && error === "net" && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Couldn't reach the server. Check your internet; it retries automatically.</p>}
      {shared && error === "setup" && <p className="mb-4 rounded-2xl bg-coral-tint p-3 text-[13.5px] font-bold text-[#B8262E]">Leaderboard isn't set up on the server yet. Admin: run <span className="font-mono">supabase/migration-2.sql</span> once in the Supabase SQL Editor.</p>}

      {loading && !rows.length ? (
        <div className="space-y-2" aria-busy="true"><Skeleton className="h-48 w-full rounded-[32px]" />{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[72px] w-full rounded-[22px]" />)}</div>
      ) : (
        <>
          {rows.length > 0 && (
            <div className="mb-5 grid grid-cols-3 items-end gap-1.5 rounded-[28px] bg-soft px-2 pt-11 sm:gap-2 sm:rounded-[32px] sm:px-3 sm:pt-12">
              {order.map((r) => { const rank = rows.indexOf(r); const t = TOP[rank]; return (
                <motion.div key={r.id + tab} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22, delay: rank * 0.08 }} className="flex min-w-0 flex-col items-center">
                  <div className="relative">{rank === 0 && <Crown className="absolute -top-8 left-1/2 z-10 h-7 w-7 -translate-x-1/2 fill-[#FFD60A] text-[#B8860B]" aria-hidden />}
                    <Avatar avatar={r.avatar} size={rank === 0 ? 76 : 58} frame={r.frame} badge={r.badge} ring={!r.frame} /></div>
                  <p className="mt-2.5 max-w-full truncate px-1 text-[13px] font-extrabold sm:text-[14px]">{r.name}{r.verified && <Tick size={14} className="ml-0.5" />}{r.me && " (you)"}</p>
                  {r.uid ? <p className="font-mono text-[10.5px] font-bold text-ink2/80">#{fmtUid(r.uid)}</p> : null}
                  <p className="font-mono text-[13px] font-bold text-ink2">{r.pts} pts</p>
                  <div className={cn("mt-2 grid w-full place-items-start rounded-t-[22px] pt-3 text-center shadow-card", heights[rank])} style={{ background: t.block }}><span className="emoji w-full text-[30px]">{t.medal}</span></div>
                </motion.div>); })}
            </div>
          )}

          <ol className="space-y-2">
            {rows.map((r, i) => { const t = i < 3 ? TOP[i] : null; return (
              <motion.li key={r.id + tab} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}
                className={cn("flex items-center gap-2.5 rounded-[22px] p-2.5 sm:gap-3 sm:p-3", r.me ? "bg-brand-tint ring-2 ring-brand" : !t && "bg-soft")}
                style={t && !r.me ? { background: t.row, boxShadow: `inset 4px 0 0 ${t.edge}` } : undefined}>
                <span className="w-7 text-center font-mono text-[15px] font-bold sm:w-8 sm:text-[16px]" aria-label={`Rank ${i + 1}`}>{t ? <span className="emoji text-[24px]">{t.medal}</span> : i + 1}</span>
                <Avatar avatar={r.avatar} size={i === 0 ? 52 : 46} frame={r.frame} badge={r.badge} />
                <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{r.name}{r.verified && <Tick size={16} className="ml-1" />}{r.me && <span className="ml-1 text-[12px] font-bold text-ink2">(you)</span>}</p>
                  <p className="truncate text-[11.5px] font-bold text-ink2">{r.uid ? <span className="font-mono">#{fmtUid(r.uid)}</span> : null}{r.uid && r.played ? " · " : ""}{r.played ? `${r.played} games` : ""}</p>
                  {r.badge && <p className="truncate text-[12px] font-bold text-ink2 sm:hidden">{r.badge.symbol} {r.badge.name}</p>}</div>
                <BadgeChip badge={r.badge} />
                <span className="text-right leading-none"><span className={cn("block font-mono font-bold", i === 0 ? "text-[19px]" : "text-[16px]")}>{r.pts}</span><span className="text-[10.5px] font-bold uppercase tracking-wide text-ink2">pts</span></span>
              </motion.li>); })}
          </ol>
          {rows.length <= 1 && !isGuest && <p className="mt-4 text-center text-ink2">{tab === "all" ? "Play a game to earn your first points." : "No points yet in this period. Play a game to get on the board."}</p>}
        </>
      )}
    </div>
  );
}
