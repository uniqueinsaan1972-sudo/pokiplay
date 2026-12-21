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
  const heights = { 0: "h-28", 1: "h-40", 2: "h-20" } as Record<number, string>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Leaderboard" sub={SUB[tab]} right={myRank > 0 ? <span className="rounded-full bg-brand-tint px-3.5 py-2 text-[13px] font-extrabold">You're #{myRank}</span> : undefined} />
      <Segmented<Period> value={tab} onChange={setTab} className="mb-4" options={[{ id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" }, { id: "all", label: "All-time" }]} />

      {!shared && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Demo Mode: this board only shows real players on this device. Connect Supabase to compete with everyone.</p>}
      {shared && isGuest && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Guests aren't ranked. Create a free account to appear here and keep your points on every device.</p>}
      {shared && error && <p className="mb-4 rounded-2xl bg-soft p-3 text-[13.5px] font-bold text-ink2">Couldn't load the shared leaderboard. Check your connection; it will retry automatically.</p>}

      {loading && !rows.length ? (
        <div className="space-y-2" aria-busy="true"><Skeleton className="h-48 w-full rounded-[32px]" />{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[72px] w-full rounded-[22px]" />)}</div>
      ) : (
        <>
          {rows.length > 0 && (
            <div className="mb-6 grid grid-cols-3 items-end gap-2 rounded-[32px] bg-soft px-3 pt-12">
              {order.map((r) => { const rank = rows.indexOf(r); const t = TOP[rank]; return (
                <motion.div key={r.id + tab} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22, delay: rank * 0.08 }} className="flex min-w-0 flex-col items-center">
                  <div className="relative">{rank === 0 && <Crown className="absolute -top-8 left-1/2 z-10 h-7 w-7 -translate-x-1/2 fill-[#FFD60A] text-[#B8860B]" aria-hidden />}
                    <Avatar avatar={r.avatar} size={rank === 0 ? 84 : 64} frame={r.frame} badge={r.badge} ring={!r.frame} /></div>
                  <p className="mt-3 max-w-full truncate text-[14px] font-extrabold">{r.name}{r.me && " (you)"}</p>
                  <p className="font-mono text-[13px] font-bold text-ink2">{r.pts}</p>
                  <div className={cn("mt-2 grid w-full place-items-start rounded-t-[22px] pt-3 text-center shadow-card", heights[rank])} style={{ background: t.block }}><span className="emoji w-full text-[30px]">{t.medal}</span></div>
                </motion.div>); })}
            </div>
          )}

          <ol className="space-y-2">
            {rows.map((r, i) => { const t = i < 3 ? TOP[i] : null; return (
              <motion.li key={r.id + tab} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}
                className={cn("flex items-center gap-3 rounded-[22px] p-3", r.me ? "bg-brand-tint ring-2 ring-brand" : !t && "bg-soft")}
                style={t && !r.me ? { background: t.row, boxShadow: `inset 4px 0 0 ${t.edge}` } : undefined}>
                <span className="w-8 text-center font-mono text-[16px] font-bold" aria-label={`Rank ${i + 1}`}>{t ? <span className="emoji text-[24px]">{t.medal}</span> : i + 1}</span>
                <Avatar avatar={r.avatar} size={i === 0 ? 54 : 48} frame={r.frame} badge={r.badge} />
                <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{r.name}{r.me && <span className="ml-1 text-[12px] font-bold text-ink2">(you)</span>}</p>
                  {r.badge && <p className="truncate text-[12px] font-bold text-ink2 sm:hidden">{r.badge.symbol} {r.badge.name}</p>}</div>
                <BadgeChip badge={r.badge} />
                <span className={cn("font-mono font-bold", i === 0 ? "text-[19px]" : "text-[16px]")}>{r.pts}</span>
              </motion.li>); })}
          </ol>
          {rows.length <= 1 && !isGuest && <p className="mt-4 text-center text-ink2">{tab === "all" ? "Play a game to earn your first points." : "No points yet in this period. Play a game to get on the board."}</p>}
        </>
      )}
    </div>
  );
}
