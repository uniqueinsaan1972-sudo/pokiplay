"use client";
import Link from "next/link";
import { Clock, Play, Users } from "lucide-react";
import type { GameMeta } from "@/types";
import { ACCENTS } from "@/config/theme";
import { GameArt } from "@/components/cards/GameArt";
import { cn } from "@/lib/utils";

const players = (g: GameMeta) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);

export function Meta({ g, className }: { g: GameMeta; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-[13px] text-ink2", className)}>
      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden />{players(g)} players</span>
      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{g.minutes} min</span>
    </div>
  );
}

/** Standard game card (4:3 art). */
export function GameCard({ game, className }: { game: GameMeta; className?: string }) {
  const c = ACCENTS[game.color];
  return (
    <Link
      href={`/games/${game.id}`}
      className={cn("group block rounded-card bg-white p-2.5 shadow-card ring-1 ring-line/70 transition duration-300 hover:-translate-y-1 hover:shadow-lift active:scale-[0.985]", className)}
    >
      <GameArt game={game} ratio="4/3" rounded="rounded-[20px]" />
      <div className="px-1.5 pb-1.5 pt-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h3 className="line-clamp-1 text-[17px] font-extrabold leading-tight">{game.title}</h3>
        </div>
        <p className="line-clamp-2 min-h-[2.6em] text-[13.5px] leading-snug text-ink2">{game.tagline}</p>
        <div className="mt-3 flex items-center justify-between">
          <Meta g={game} />
          <span className="grid h-9 w-9 place-items-center rounded-full transition group-hover:scale-110" style={{ background: c.solid, color: c.ink }} aria-label={`Play ${game.title}`}>
            <Play className="h-4 w-4 fill-current" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Compact horizontal row (library lists / recents). */
export function GameRow({ game, sub }: { game: GameMeta; sub?: string }) {
  return (
    <Link href={`/games/${game.id}`} className="group flex items-center gap-3 rounded-[20px] bg-white p-2.5 ring-1 ring-line/70 transition hover:shadow-card active:scale-[0.99]">
      <div className="w-20 shrink-0"><GameArt game={game} ratio="1/1" compact rounded="rounded-[16px]" /></div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[16px] font-extrabold">{game.title}</h3>
        <p className="truncate text-[13px] text-ink2">{sub ?? game.tagline}</p>
      </div>
      <span className="mr-1 grid h-9 w-9 place-items-center rounded-full bg-surface transition group-hover:bg-accent"><Play className="h-4 w-4 fill-current" aria-hidden /></span>
    </Link>
  );
}

/** Large featured card (16:10). */
export function FeaturedCard({ game, label = "Featured" }: { game: GameMeta; label?: string }) {
  const c = ACCENTS[game.color];
  return (
    <Link href={`/games/${game.id}`} className="group relative block overflow-hidden rounded-[28px] bg-white p-3 shadow-card ring-1 ring-line/70 transition duration-300 hover:shadow-lift md:grid md:grid-cols-2 md:gap-6 md:p-4">
      <GameArt game={game} ratio="16/10" rounded="rounded-[22px]" />
      <div className="px-2 pb-2 pt-4 md:flex md:flex-col md:justify-center md:p-4">
        <span className="mb-2 inline-flex w-fit items-center rounded-full px-3 py-1 text-[12px] font-extrabold" style={{ background: c.tint, color: c.deep }}>{label}</span>
        <h3 className="text-[24px] font-extrabold leading-tight md:text-[32px]">{game.title}</h3>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink2 md:text-[16px]">{game.desc}</p>
        <Meta g={game} className="mt-3" />
        <span className="mt-4 inline-flex h-12 w-fit items-center gap-2 rounded-[16px] bg-accent px-5 font-heading text-[15px] font-extrabold text-[color:var(--accent-ink)] shadow-[0_8px_20px_-6px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition group-hover:-translate-y-0.5">
          <Play className="h-4 w-4 fill-current" aria-hidden /> Play now
        </span>
      </div>
    </Link>
  );
}
