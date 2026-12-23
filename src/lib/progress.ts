"use client";
import { useMemo } from "react";
import { useContent } from "@/lib/content";
import { useApp } from "@/lib/store";
import { badgeProgress, type BadgeDef } from "@/config/badges";
import { useLeaderboard } from "@/lib/leaderboard";
import { bestFrameForGames, frameById, frameState } from "@/config/frames";

/** Enabled badges as the admin defined them. */
export function useBadgeDefs(): BadgeDef[] {
  const { badges } = useContent();
  return useMemo(() => badges.filter((b) => b.enabled), [badges]);
}

export type BadgeRow = { def: BadgeDef; progress: number; earned: boolean; at?: number };
/** Every badge with the player's progress, earned ones first. */
export function useMyBadges(): BadgeRow[] {
  const { stats } = useApp();
  const defs = useBadgeDefs();
  return useMemo(() => defs.map((def) => {
    const progress = badgeProgress(def, stats), at = stats.badgeDates?.[def.id];
    return { def, progress: Math.min(progress, def.target), earned: !!at || progress >= def.target, at };
  }), [defs, stats]);
}

/** The badge the player chose to show on their picture (only if it is earned and still enabled). */
export function useEquippedBadge(): BadgeDef | null {
  const { user } = useApp();
  const rows = useMyBadges();
  return rows.find((r) => r.earned && r.def.id === user?.badge)?.def ?? null;
}

/** Real all-time leaderboard rank (shared with every player when Supabase is on; just you in Demo Mode). */
export function useMyRank(): number {
  const { myRank, rows } = useLeaderboard("all");
  return myRank > 0 ? myRank : rows.length + 1;
}

/** Frame shown on the player's picture: their choice if unlocked, otherwise the best games-based frame they have ("none" turns it off). */
export function useEquippedFrame(): string | null {
  const { user, stats } = useApp();
  const rank = useMyRank();
  if (user?.frame === "none") return null;
  const chosen = frameById(user?.frame);
  if (chosen && frameState(chosen, stats, rank, user?.giftFrames).unlocked) return chosen.id;
  return bestFrameForGames(stats.played)?.id ?? null;
}
