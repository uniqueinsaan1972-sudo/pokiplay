"use client";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Chip, EmptyState, SectionHeader, inputCls } from "@/components/cards/ui";
import { FeaturedCard, GameCard } from "@/components/cards/GameCard";
import { ACCENTS } from "@/config/theme";
import { CATEGORIES, addedGames as allAdded, newGames as allNew, popularGames as allPopular } from "@/config/games";
import { useContent, useEnabledGames } from "@/lib/content";

import type { Category } from "@/types";

// PAGE 05 — Game library
export default function GamesPage() {
  const GAMES = useEnabledGames();
  const content = useContent();
  const popularGames = () => allPopular().filter((g) => GAMES.includes(g));
  const newGames = () => allNew().filter((g) => GAMES.includes(g));
  const addedGames = () => allAdded().filter((g) => GAMES.includes(g));
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const filtering = q.trim() !== "" || cat !== "All";
  const results = useMemo(() => GAMES.filter((g) => (cat === "All" || g.category === cat) && (q.trim() === "" || `${g.title} ${g.tagline} ${g.category}`.toLowerCase().includes(q.trim().toLowerCase()))), [q, cat, GAMES]);

  return (
    <div>
      <PageHeading title="Games" sub="16 creative mini-games for any kind of night." />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink2" aria-hidden />
        <input aria-label="Search games" className={`${inputCls} pl-12 pr-12`} placeholder="Search games, e.g. voice, word, party…" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button aria-label="Clear search" onClick={() => setQ("")} className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full hover:bg-white"><X className="h-5 w-5" /></button>}
      </div>
      <div className="no-scrollbar -mx-5 mb-7 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Categories">
        <Chip active={cat === "All"} onClick={() => setCat("All")}>All</Chip>
        {CATEGORIES.map((c) => <Chip key={c.id} active={cat === c.id} color={ACCENTS[c.color].solid} onClick={() => setCat(c.id)}><span className="emoji">{c.emoji}</span>{c.id}</Chip>)}
      </div>

      {filtering ? (
        results.length ? (
          <>
            <p className="mb-3 text-[14px] font-semibold text-ink2">{results.length} game{results.length > 1 ? "s" : ""}</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{results.map((g) => <GameCard key={g.id} game={g} />)}</div>
          </>
        ) : (
          <EmptyState emoji="🕵️" title="No games found" body="Try a different word or clear the filter."><button onClick={() => { setQ(""); setCat("All"); }} className="font-extrabold underline">Reset filters</button></EmptyState>
        )
      ) : (
        <div className="space-y-10">
          {(GAMES.find((g) => g.id === content.featuredGame) ?? GAMES[5] ?? GAMES[0]) && <FeaturedCard game={GAMES.find((g) => g.id === content.featuredGame) ?? GAMES[5] ?? GAMES[0]} />}
          <section><SectionHeader title="Popular" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{popularGames().map((g) => <GameCard key={g.id} game={g} />)}</div></section>
          <section><SectionHeader title="New" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{newGames().map((g) => <GameCard key={g.id} game={g} />)}</div></section>
          <section><SectionHeader title="Recently added" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{addedGames().map((g) => <GameCard key={g.id} game={g} />)}</div></section>
          <section><SectionHeader title="All games" /><div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{GAMES.map((g) => <GameCard key={g.id} game={g} />)}</div></section>
        </div>
      )}
    </div>
  );
}
