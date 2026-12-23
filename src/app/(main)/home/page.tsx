"use client";
import Link from "next/link";
import { ChevronRight, DoorOpen, PartyPopper, Plus, Trophy } from "lucide-react";
import { LinkButton } from "@/components/buttons/Button";
import { FeaturedCard } from "@/components/cards/GameCard";
import { GameArt } from "@/components/cards/GameArt";
import { Avatar } from "@/components/cards/Avatar";
import { Mascot } from "@/components/cards/Logo";
import { SectionRow, useGameSections } from "@/components/cards/SectionRow";
import { SectionHeader } from "@/components/cards/ui";
import { GAMES as ALL_GAMES, gameById } from "@/config/games";
import { useContent, useEnabledGames } from "@/lib/content";
import { useEquippedBadge, useEquippedFrame } from "@/lib/progress";
import { useApp } from "@/lib/store";
import { timeAgo } from "@/lib/utils";
import { fmtUid } from "@/lib/profile";
import { Tick } from "@/components/cards/Tick";

// PAGE 04 — Home dashboard (mobile-first)
export default function HomePage() {
  const { user, stats, friends, notifs } = useApp();
  const GAMES = useEnabledGames();
  const content = useContent();
  const sections = useGameSections();
  const badge = useEquippedBadge();
  const frame = useEquippedFrame();
  const day = Math.floor(Date.now() / 86400000);
  const featured = GAMES.find((g) => g.id === content.featuredGame) ?? GAMES[day % GAMES.length] ?? ALL_GAMES[0];
  const continueList = (stats.recent.length ? stats.recent.map((r) => gameById(r.gameId)!).filter(Boolean) : [GAMES[12], GAMES[4], GAMES[8], GAMES[1]]).filter((g) => g && GAMES.includes(g)).filter((g, i, a) => a.indexOf(g) === i).slice(0, 6);
  const online = friends.filter((f) => f.status === "friend" && f.online);
  const unread = notifs.filter((n) => !n.read).length;
  const quick = [{ l: "Games", v: stats.played, bg: "#E4EEFF" }, { l: "Wins", v: stats.wins, bg: "#D9FAF6" }, { l: "Points", v: stats.points, bg: "#FFF6CC" }];

  return (
    <div className="space-y-7 md:space-y-12">
      {/* Phone: compact, colourful header. The big "Ready to play?" hero below is for tablets and computers. */}
      <section className="relative overflow-hidden rounded-[28px] p-4 text-white md:hidden" style={{ background: "linear-gradient(135deg,#12C9B5 0%,#3B82F6 58%,#8B5CF6 100%)" }}>
        <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/20" aria-hidden />
        <div className="pointer-events-none absolute -bottom-14 -left-8 h-36 w-36 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex items-center gap-3">
          <Link href="/profile" aria-label="Open your profile" className="shrink-0 transition active:scale-95"><Avatar avatar={user?.avatar ?? { emoji: "😎", color: "brand" }} size={50} frame={frame} badge={badge} ring /></Link>
          <div className="min-w-0 flex-1"><p className="truncate text-[18px] font-extrabold leading-tight">Hey, {user?.username}{user?.tick && <Tick size={17} className="ml-1" />} <span className="emoji">👋</span></p>{user?.uid ? <p className="font-mono text-[12px] font-bold text-white/80">ID {fmtUid(user.uid)}</p> : <p className="text-[12px] font-bold text-white/80">Let&apos;s play something fun</p>}</div>
          {unread > 0 && <Link href="/notifications" className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold text-ink shadow-card">{unread} new</Link>}
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <Link href="/room/create" className="flex flex-col gap-2 rounded-[22px] bg-white p-3.5 text-ink shadow-card transition active:scale-95"><span className="grid h-10 w-10 place-items-center rounded-2xl text-white" style={{ background: "linear-gradient(135deg,#FF9C43,#FF4F7B)" }}><PartyPopper className="h-5 w-5" aria-hidden /></span><span className="text-[16px] font-extrabold leading-tight">Create room<span className="block text-[12px] font-bold text-ink2">Host a game</span></span></Link>
          <Link href="/room/join" className="flex flex-col gap-2 rounded-[22px] bg-white/20 p-3.5 ring-1 ring-white/40 backdrop-blur transition active:scale-95"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-[#3B82F6]"><DoorOpen className="h-5 w-5" aria-hidden /></span><span className="text-[16px] font-extrabold leading-tight">Join room<span className="block text-[12px] font-bold text-white/80">Enter a code</span></span></Link>
        </div>
        <div className="relative mt-3 grid grid-cols-3 gap-2">
          {quick.map((q) => <Link key={q.l} href={q.l === "Points" ? "/leaderboard" : "/profile"} className="rounded-2xl bg-white/20 px-3 py-2 text-center ring-1 ring-white/30 transition active:scale-95"><p className="font-mono text-[20px] font-bold leading-none">{q.v}</p><p className="mt-1 text-[11.5px] font-bold text-white/85">{q.l}</p></Link>)}
        </div>
        <Link href="/leaderboard" className="relative mt-3 flex items-center justify-center gap-2 rounded-full bg-white/20 py-2 text-[13px] font-extrabold ring-1 ring-white/30 active:scale-95"><Trophy className="h-4 w-4" aria-hidden />See the leaderboard</Link>
      </section>

      <section className="relative hidden overflow-hidden rounded-[32px] bg-soft px-5 pb-6 pt-5 md:block md:px-12 md:py-14">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-yellow/30 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-3">
          <Link href="/profile" aria-label="Open your profile" className="shrink-0 transition active:scale-95"><Avatar avatar={user?.avatar ?? { emoji: "😎", color: "brand" }} size={52} frame={frame} badge={badge} ring /></Link>
          <div className="min-w-0 flex-1"><p className="text-[12.5px] font-bold text-ink2">Welcome back</p><p className="truncate text-[19px] font-extrabold">{user?.username} <span className="emoji">👋</span></p></div>
          {unread > 0 && <Link href="/notifications" className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold shadow-card">{unread} new</Link>}
        </div>
        <h1 className="relative mt-6 text-[38px] font-extrabold leading-[1.02] md:text-[68px]">Ready to play?</h1>
        <p className="relative mt-2 max-w-md text-[16px] text-ink2 md:text-[19px]">Your next game night starts here.</p>
        <div className="relative mt-5 grid grid-cols-2 gap-3 sm:flex md:mt-7">
          <LinkButton href="/room/create" size="lg" icon={<Plus className="h-5 w-5" />}>Create room</LinkButton>
          <LinkButton href="/room/join" size="lg" variant="white" icon={<DoorOpen className="h-5 w-5" />}>Join room</LinkButton>
        </div>
        <div className="pointer-events-none absolute -bottom-3 right-2"><Mascot mood="wink" size={230} className="drop-shadow-[0_18px_22px_rgba(15,168,152,.3)]" /></div>
      </section>

      <section className="hidden grid-cols-3 gap-2.5 md:grid" aria-label="Your stats">
        {quick.map((q) => <Link key={q.l} href="/profile" className="rounded-[22px] p-3.5 transition active:scale-95" style={{ background: q.bg }}><p className="font-mono text-[24px] font-bold leading-none">{q.v}</p><p className="mt-1 text-[12.5px] font-bold text-ink/70">{q.l}</p></Link>)}
      </section>

      <section><FeaturedCard game={featured} label="Game of the day" /></section>

      <section>
        <SectionHeader title="Continue playing" />
        <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
          {continueList.map((g) => (
            <Link key={g.id} href={`/games/${g.id}`} className="group w-[40vw] max-w-[210px] shrink-0 snap-start rounded-[24px] bg-white p-2 ring-1 ring-line/70 transition hover:shadow-card active:scale-[0.97] md:w-[210px]">
              <GameArt game={g} ratio="1/1" rounded="rounded-[18px]" compact />
              <p className="mt-2 truncate px-1 text-[15px] font-extrabold">{g.title}</p>
              <p className="px-1 pb-1 text-[12.5px] text-ink2">{g.minutes} min · {g.category}</p>
            </Link>
          ))}
        </div>
      </section>

      {sections.slice(0, 2).map((s, i) => <SectionRow key={s.id} section={s} seeAll={i === 0} />)}

      <section className="grid gap-7 md:grid-cols-2 md:gap-10">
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
        <div>
          <SectionHeader title="Recently played" action="History" href="/profile" />
          {stats.recent.length === 0 ? (
            <p className="rounded-card bg-soft p-6 text-[15px] text-ink2">Nothing yet — your finished games will show up here. <Link href="/games" className="font-extrabold text-ink underline">Pick a game</Link></p>
          ) : (
            <ul className="space-y-2">
              {stats.recent.slice(0, 4).map((r, i) => { const g = gameById(r.gameId); if (!g) return null; return (
                <li key={i}><Link href={`/games/${g.id}`} className="flex items-center gap-3 rounded-[20px] bg-soft p-3 transition active:scale-[0.99]">
                  <div className="w-14 shrink-0"><GameArt game={g} ratio="1/1" compact rounded="rounded-[14px]" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{g.title}</p><p className="text-[13px] text-ink2">{timeAgo(r.at)} · {r.score} pts</p></div>
                  <span className="rounded-full bg-white px-3 py-1 text-[13px] font-extrabold">#{r.rank}</span><ChevronRight className="h-4 w-4 text-ink2" aria-hidden />
                </Link></li>); })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
