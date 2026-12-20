"use client";
import Link from "next/link";
import { DoorOpen, Plus } from "lucide-react";
import { LinkButton } from "@/components/buttons/Button";
import { FeaturedCard, GameCard, GameRow } from "@/components/cards/GameCard";
import { GameArt } from "@/components/cards/GameArt";
import { Avatar } from "@/components/cards/Avatar";
import { SectionHeader } from "@/components/cards/ui";
import { GAMES as ALL_GAMES, gameById, popularGames as allPopular } from "@/config/games";
import { useContent, useEnabledGames } from "@/lib/content";

import { useApp } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

// PAGE 04 — Home dashboard
export default function HomePage() {
  const { user, stats, friends } = useApp();
  const GAMES = useEnabledGames();
  const content = useContent();
  const popularGames = () => allPopular().filter((g) => GAMES.includes(g));
  const day = Math.floor(Date.now() / 86400000);
  const featured = GAMES.find((g) => g.id === content.featuredGame) ?? GAMES[day % GAMES.length] ?? ALL_GAMES[0];
  const continueList = (stats.recent.length ? stats.recent.map((r) => gameById(r.gameId)!).filter(Boolean) : [GAMES[12], GAMES[4], GAMES[8], GAMES[1]]).filter((g) => g && GAMES.includes(g)).filter((g, i, a) => a.indexOf(g) === i).slice(0, 6);
  const forFriends = GAMES.filter((g) => g.category === "Party" || g.id === "reaction-race" || g.id === "finger-picker").slice(0, 4);
  const online = friends.filter((f) => f.status === "friend" && f.online);

  return (
    <div className="space-y-10 md:space-y-14">
      <section className="relative overflow-hidden rounded-[32px] bg-soft px-6 pb-7 pt-8 md:px-12 md:py-14">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-violet/20 blur-3xl" aria-hidden />
        <p className="relative mb-2 text-[14px] font-bold text-ink2">Hey {user?.username} <span className="emoji">👋</span></p>
        <h1 className="relative text-[44px] font-extrabold leading-[1.02] md:text-[68px]">Ready to Play?</h1>
        <p className="relative mt-2 max-w-md text-[17px] text-ink2 md:text-[19px]">Your next game night starts here.</p>
        <div className="relative mt-6 grid gap-3 sm:flex">
          <LinkButton href="/room/create" size="lg" icon={<Plus className="h-5 w-5" />}>Create Room</LinkButton>
          <LinkButton href="/room/join" size="lg" variant="white" icon={<DoorOpen className="h-5 w-5" />}>Join Room</LinkButton>
        </div>
        <div className="emoji pointer-events-none absolute -bottom-2 right-3 hidden text-[120px] opacity-90 md:block" style={{ filter: "drop-shadow(0 20px 20px rgba(0,0,0,.18))" }} aria-hidden>🎮</div>
      </section>

      <section><FeaturedCard game={featured} label="Game of the day" /></section>

      <section>
        <SectionHeader title="Continue playing" />
        <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
          {continueList.map((g) => (
            <Link key={g.id} href={`/games/${g.id}`} className="group w-[168px] shrink-0 rounded-[24px] bg-white p-2 ring-1 ring-line/70 transition hover:shadow-card active:scale-[0.97] md:w-[210px]">
              <GameArt game={g} ratio="1/1" rounded="rounded-[18px]" compact />
              <p className="mt-2 truncate px-1 text-[15px] font-extrabold">{g.title}</p>
              <p className="px-1 pb-1 text-[12.5px] text-ink2">{g.minutes} min · {g.category}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Popular games" action="See all" href="/games" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{popularGames().concat(GAMES.filter((g) => !g.tag).slice(0, 1)).map((g) => <GameCard key={g.id} game={g} />)}</div>
      </section>

      <section>
        <SectionHeader title="Games for friends" />
        <div className="grid gap-3 md:grid-cols-2">{forFriends.map((g) => <GameRow key={g.id} game={g} sub={`${g.min}–${g.max} players · ${g.minutes} min`} />)}</div>
      </section>

      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <SectionHeader title="Recently played" />
          {stats.recent.length === 0 ? (
            <p className="rounded-card bg-soft p-6 text-[15px] text-ink2">Nothing yet — your finished games will show up here. <Link href="/games" className="font-extrabold text-ink underline">Pick a game</Link></p>
          ) : (
            <ul className="space-y-2">
              {stats.recent.slice(0, 4).map((r, i) => { const g = gameById(r.gameId)!; return (
                <li key={i} className="flex items-center gap-3 rounded-[20px] bg-soft p-3">
                  <div className="w-14 shrink-0"><GameArt game={g} ratio="1/1" compact rounded="rounded-[14px]" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{g.title}</p><p className="text-[13px] text-ink2">{timeAgo(r.at)} · {r.score} pts</p></div>
                  <span className="rounded-full bg-white px-3 py-1 text-[13px] font-extrabold">#{r.rank}</span>
                </li>); })}
            </ul>
          )}
        </div>
        <div>
          <SectionHeader title="Friends online" action="All friends" href="/friends" />
          <div className="rounded-card bg-soft p-4">
            {online.length === 0 ? <p className="p-2 text-ink2">No friends online right now.</p> : (
              <ul className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
                {online.map((f) => <li key={f.id} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"><Avatar avatar={f.avatar} size={60} online /><span className="max-w-full truncate text-[13px] font-bold">{f.username}</span></li>)}
              </ul>
            )}
            <LinkButton href="/room/create" variant="white" full className="mt-4">Invite them to a room</LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}
