"use client";
import { useState } from "react";
import Link from "next/link";
import { Pencil, Settings as Cog, Trophy } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { Button, IconButton, LinkButton } from "@/components/buttons/Button";
import { Modal } from "@/components/modals/Modal";
import { GameArt } from "@/components/cards/GameArt";
import { Field, SectionHeader, inputCls } from "@/components/cards/ui";
import { ACHIEVEMENTS } from "@/config/achievements";
import { gameById } from "@/config/games";
import { AVATAR_COLORS, AVATAR_EMOJIS } from "@/config/theme";
import { useApp } from "@/lib/store";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import type { AvatarSpec } from "@/types";

// PAGE 14 — Profile
export default function Profile() {
  const { user, stats, updateUser } = useApp();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [av, setAv] = useState<AvatarSpec>({ emoji: "😎", color: "lime" });
  if (!user) return null;
  const open = () => { setName(user.username); setBio(user.bio); setAv(user.avatar); setEdit(true); };
  const favs = user.favourites.map(gameById).filter(Boolean);
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;

  const tiles = [
    { l: "Games played", v: stats.played, bg: "#E4EEFF" }, { l: "Wins", v: stats.wins, bg: "#F0FFB8" },
    { l: "Win rate", v: `${winRate}%`, bg: "#FFEEDB" }, { l: "Achievements", v: `${stats.achievements.length}/${ACHIEVEMENTS.length}`, bg: "#EEE8FF" },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-9">
      <section className="relative overflow-hidden rounded-[32px] bg-soft p-6 text-center md:p-10">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-lime/50 blur-3xl" aria-hidden />
        <div className="absolute right-4 top-4 flex gap-1"><IconButton label="Edit profile" onClick={open} className="bg-white shadow-card"><Pencil className="h-5 w-5" /></IconButton><Link href="/settings" aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card transition active:scale-90"><Cog className="h-5 w-5" /></Link></div>
        <div className="relative grid place-items-center"><Avatar avatar={user.avatar} size={112} ring /></div>
        <h1 className="relative mt-4 text-[32px] font-extrabold">{user.username}</h1>
        <p className="relative mx-auto mt-1 max-w-sm text-[15px] text-ink2">{user.bio}</p>
        <p className="relative mt-2 text-[13px] font-semibold text-ink2">Joined {formatDate(user.joined)}</p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => <div key={t.l} className="rounded-[24px] p-4" style={{ background: t.bg }}><p className="font-mono text-[30px] font-bold">{t.v}</p><p className="text-[13px] font-bold text-ink/70">{t.l}</p></div>)}
      </section>

      <section>
        <SectionHeader title="Achievements" />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {ACHIEVEMENTS.map((a) => { const got = stats.achievements.includes(a.id); return (
            <li key={a.id} className={cn("rounded-[22px] p-4 text-center", got ? "bg-white shadow-card ring-1 ring-ink/10" : "bg-soft")}>
              <span className={cn("emoji block text-[40px]", !got && "opacity-30 grayscale")} style={got ? { filter: "drop-shadow(0 8px 8px rgba(0,0,0,.15))" } : undefined}>{a.emoji}</span>
              <p className="mt-1 text-[14px] font-extrabold">{a.title}</p><p className="text-[12px] text-ink2">{a.desc}</p>
            </li>); })}
        </ul>
      </section>

      <section>
        <SectionHeader title="Favourite games" />
        {favs.length === 0 ? <p className="rounded-card bg-soft p-5 text-ink2">Tap the heart on any game to pin it here.</p> : (
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">{favs.map((g) => g && (
            <Link key={g.id} href={`/games/${g.id}`} className="w-[150px] shrink-0 rounded-[22px] bg-white p-2 ring-1 ring-line/70 active:scale-95"><GameArt game={g} ratio="1/1" compact rounded="rounded-[17px]" /><p className="truncate px-1 pb-1 pt-2 text-[14px] font-extrabold">{g.title}</p></Link>))}</div>
        )}
      </section>

      <section>
        <SectionHeader title="Recent activity" />
        {stats.recent.length === 0 ? <div className="rounded-card bg-soft p-5"><p className="text-ink2">No games yet.</p><LinkButton href="/games" className="mt-3" size="sm">Play your first game</LinkButton></div> : (
          <ul className="space-y-2">{stats.recent.slice(0, 6).map((r, i) => { const g = gameById(r.gameId)!; return (
            <li key={i} className="flex items-center gap-3 rounded-[20px] bg-soft p-3"><span className="emoji grid h-11 w-11 place-items-center rounded-xl bg-white text-[24px]">{g.emoji}</span>
              <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{g.title}</p><p className="text-[13px] text-ink2">{timeAgo(r.at)} · {r.players} players</p></div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold">{r.rank === 1 && <Trophy className="h-3.5 w-3.5 text-orange" aria-hidden />}#{r.rank} · {r.score} pts</span></li>); })}</ul>
        )}
      </section>

      <Modal open={edit} onClose={() => setEdit(false)} title="Edit profile">
        <div className="mb-4 grid place-items-center"><Avatar avatar={av} size={88} ring /></div>
        <div className="mb-3 grid grid-cols-8 gap-1.5">{AVATAR_EMOJIS.map((e) => <button key={e} aria-label={e} onClick={() => setAv({ ...av, emoji: e })} className={cn("emoji grid aspect-square place-items-center rounded-xl text-[20px]", av.emoji === e ? "bg-ink/10 ring-2 ring-ink" : "bg-surface")}>{e}</button>)}</div>
        <div className="mb-5 flex justify-center gap-3">{AVATAR_COLORS.map((c) => <button key={c} aria-label={c} onClick={() => setAv({ ...av, color: c })} className={cn("h-8 w-8 rounded-full", av.color === c && "ring-2 ring-ink ring-offset-2")} style={{ background: { lime: "#B9F500", blue: "#4388FF", coral: "#FF6B72", orange: "#FF9C43", violet: "#9875FF", aqua: "#45D9CE" }[c] }} />)}</div>
        <div className="space-y-3">
          <Field label="Username"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={16} /></Field>
          <Field label="Bio" hint={`${bio.length}/80`}><textarea className={cn(inputCls, "h-24 resize-none py-3")} value={bio} onChange={(e) => setBio(e.target.value.slice(0, 80))} /></Field>
        </div>
        <Button full size="lg" className="mt-5" disabled={name.trim().length < 3} onClick={() => { updateUser({ username: name.trim(), bio: bio.trim(), avatar: av }); setEdit(false); }}>Save changes</Button>
      </Modal>
    </div>
  );
}
