"use client";
import { useMemo } from "react";
import Link from "next/link";
import { GameCard } from "@/components/cards/GameCard";
import { useContent, useEnabledGames } from "@/lib/content";
import type { GameSection } from "@/config/sections";
import type { GameMeta } from "@/types";

export type ResolvedSection = GameSection & { games: GameMeta[] };

/** Admin-controlled sections (Admin → Game sections), resolved to real, enabled games. Empty sections are dropped. */
export function useGameSections(): ResolvedSection[] {
  const { sections } = useContent();
  const games = useEnabledGames();
  return useMemo(() => sections.filter((s) => s.visible)
    .map((s) => ({ ...s, games: s.gameIds.map((id) => games.find((g) => g.id === id)).filter((g): g is GameMeta => !!g) }))
    .filter((s) => s.games.length > 0), [sections, games]);
}

/** Title + a horizontally swipeable row of game cards (snaps on mobile). */
export function SectionRow({ section, seeAll }: { section: ResolvedSection; seeAll?: boolean }) {
  return (
    <section aria-label={section.title}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[22px] font-extrabold md:text-[26px]"><span className="emoji text-[22px] md:text-[26px]" aria-hidden>{section.emoji}</span>{section.title}</h2>
        {seeAll && <Link href="/games" className="text-[14px] font-bold text-ink2 hover:text-ink">See all</Link>}
      </div>
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
        {section.games.map((g) => <div key={g.id} className="w-[44vw] max-w-[230px] shrink-0 snap-start md:w-[220px]"><GameCard game={g} /></div>)}
      </div>
    </section>
  );
}
