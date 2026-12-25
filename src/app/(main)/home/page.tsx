"use client";
import Link from "next/link";
import { ChevronRight, DoorOpen, Plus } from "lucide-react";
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
import { Emoji3D } from "@/components/cards/Emoji3D";
import { GameOfDay } from "@/components/cards/GameOfDay";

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
      {/* Phone: soft aqua welcome panel (Create/Join, stats, leaderboard). The big hero below is for tablets and computers. */}
      <section className="relative overflow-hidden rounded-[24px] p-4 shadow-[0_14px_34px_-18px_rgba(15,168,152,.55)] ring-1 ring-white/80 md:hidden" style={{ background: "linear-gradient(165deg,#E6FBF8 0%,#D3F2EE 62%,#E4FAF6 100%)" }}>
        <div className="pointer-events-none absolute inset-0 rounded-[24px] shadow-[inset_0_1px_0_rgba(255,255,255,.95)]" aria-hidden />
        <div className="relative flex items-center gap-3">
          <Link href="/profile" aria-label="Open your profile" className="shrink-0 transition active:scale-95"><Avatar avatar={user?.avatar ?? { emoji: "😎", color: "brand" }} size={62} frame={frame} badge={badge} online ring /></Link>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[19px] font-extrabold leading-tight"><span className="truncate">Hey, {user?.username}</span>{user?.tick && <Tick size={18} />}</p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold text-ink2">{user?.uid ? `ID ${fmtUid(user.uid)}` : "Let's play something fun"}</p>
          </div>
          <Link href="/notifications" aria-label={unread ? `${unread} new notifications` : "Notifications"} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white py-1.5 pl-3 pr-2 text-[13px] font-extrabold shadow-[0_4px_12px_-4px_rgba(23,25,29,.25)] transition active:scale-95">{unread > 0 ? `${unread} new` : "Hi!"}<Emoji3D name="wave" size={24} /></Link>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <Link href="/room/create" className="flex min-w-0 items-center gap-2.5 rounded-[18px] bg-white p-2.5 shadow-[0_8px_18px_-10px_rgba(23,25,29,.3)] ring-1 ring-black/[.03] transition duration-100 active:scale-[0.97]">
            <Emoji3D name="tileRed" size={44} /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">Create room</span><span className="block truncate text-[12px] font-semibold text-ink2">Host a game</span></span><ChevronRight className="h-4 w-4 shrink-0 text-ink2" aria-hidden />
          </Link>
          <Link href="/room/join" className="flex min-w-0 items-center gap-2.5 rounded-[18px] bg-[#BFF0E9] p-2.5 shadow-[0_8px_18px_-10px_rgba(15,168,152,.5)] ring-1 ring-white/70 transition duration-100 active:scale-[0.97]">
            <Emoji3D name="tileDoor" size={44} /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">Join room</span><span className="block truncate text-[12px] font-semibold text-ink2">Enter a code</span></span><ChevronRight className="h-4 w-4 shrink-0 text-ink2" aria-hidden />
          </Link>
        </div>
        <div className="relative mt-2.5 grid grid-cols-3 gap-2">
          {[{ l: "Games", v: stats.played, n: "controller" as const, href: "/profile" }, { l: "Wins", v: stats.wins, n: "trophy" as const, href: "/profile" }, { l: "Points", v: stats.points, n: "star" as const, href: "/leaderboard" }].map((q) => (
            <Link key={q.l} href={q.href} className="flex min-w-0 items-center justify-center gap-1.5 rounded-[16px] bg-white px-2 py-2.5 shadow-[0_6px_14px_-10px_rgba(23,25,29,.3)] transition duration-100 active:scale-[0.97]">
              <Emoji3D name={q.n} size={28} pulseKey={q.v} />
              <span className="min-w-0 leading-none"><span className="block truncate font-mono text-[16px] font-bold tabular-nums">{q.v}</span><span className="mt-1 block text-[11.5px] font-semibold text-ink2">{q.l}</span></span>
            </Link>
          ))}
        </div>
        <Link href="/leaderboard" className="relative mt-2.5 flex h-12 items-center justify-center gap-2 rounded-full bg-[#BFF0E9]/90 text-[14.5px] font-extrabold shadow-[inset_0_1px_0_rgba(255,255,255,.8)] ring-1 ring-white/70 transition duration-100 active:scale-[0.98]"><Emoji3D name="trophy" size={26} />See the leaderboard<ChevronRight className="h-4 w-4" aria-hidden /></Link>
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

      <section className="md:hidden"><GameOfDay game={featured} /></section>
      <section className="hidden md:block"><FeaturedCard game={featured} label="Game of the day" /></section>

      <section>
        <div className="mb-3 flex items-end justify-between"><h2 className="text-[22px] font-extrabold md:text-[26px]">Continue playing</h2><Link href="/games" className="inline-flex items-center gap-0.5 text-[14px] font-extrabold text-[#0FA898]">See all<ChevronRight className="h-4 w-4" aria-hidden /></Link></div>
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-pl-5 px-5 pb-3 [-webkit-overflow-scrolling:touch] md:mx-0 md:px-0">
          {continueList.map((g) => (
            <Link key={g.id} href={`/games/${g.id}`} className="group w-[152px] shrink-0 snap-start rounded-[18px] bg-white p-1.5 shadow-[0_8px_20px_-12px_rgba(23,25,29,.3)] ring-1 ring-line/60 transition duration-100 active:scale-[0.97] md:w-[210px]">
              <GameArt game={g} ratio="16/10" rounded="rounded-[14px]" compact />
              <p className="mt-2 truncate px-1 text-[15px] font-extrabold">{g.title}</p>
              <p className="truncate px-1 pb-1 text-[12.5px] font-medium text-ink2">{g.minutes} min · {g.category}</p>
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
