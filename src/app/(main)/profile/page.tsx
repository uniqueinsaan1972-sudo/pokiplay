"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Award, Camera, ChevronDown, Copy, Frame as FrameIcon, Gamepad2, History, ImagePlus, Lock, Pencil, Settings as Cog, Trash2, Trophy } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { BadgeIcon } from "@/components/cards/BadgeIcon";
import { Button, IconButton, LinkButton } from "@/components/buttons/Button";
import { Modal } from "@/components/modals/Modal";
import { GameArt } from "@/components/cards/GameArt";
import { GameIcon } from "@/components/cards/GameIcon";
import { Field, SectionHeader, Toggle, inputCls } from "@/components/cards/ui";
import { fmtUid } from "@/lib/profile";
import { Tick } from "@/components/cards/Tick";
import { toast } from "@/lib/toast";
import { METRICS, TIERS } from "@/config/badges";
import { FRAMES, frameState, type Frame } from "@/config/frames";
import { gameById } from "@/config/games";
import { ACCENTS, AVATAR_COLORS, AVATAR_EMOJIS } from "@/config/theme";
import { processAvatarPhoto } from "@/lib/avatar-photo";
import { useEquippedBadge, useEquippedFrame, useMyBadges, useMyRank, type BadgeRow } from "@/lib/progress";
import { useApp } from "@/lib/store";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import type { AvatarSpec } from "@/types";

type Tab = "badges" | "frames" | "top" | "recent";

function Accordion({ id, open, onToggle, icon, title, meta, children }: { id: Tab; open: Tab | null; onToggle: () => void; icon: ReactNode; title: string; meta: string; children: ReactNode }) {
  const isOpen = open === id;
  return (
    <motion.section layout transition={{ type: "spring", stiffness: 320, damping: 34 }} id={`sec-${id}`} className="scroll-mt-20 overflow-hidden rounded-[28px] bg-soft">
      <button onClick={onToggle} aria-expanded={isOpen} aria-controls={`panel-${id}`} className="flex w-full items-center gap-3 px-4 py-4 text-left">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-card">{icon}</span>
        <span className="min-w-0 flex-1"><span className="block text-[18px] font-extrabold">{title}</span><span className="block truncate text-[13px] text-ink2">{meta}</span></span>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}><ChevronDown className="h-5 w-5 text-ink2" aria-hidden /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div id={`panel-${id}`} role="region" aria-label={title} key="content" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="px-3 pb-5 sm:px-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

const pop = (i: number) => ({ initial: { opacity: 0, y: 14, scale: 0.86 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { delay: 0.05 + i * 0.045, type: "spring" as const, stiffness: 300, damping: 22 } });
const Bar = ({ value, max, color = "#17D4C0" }: { value: number; max: number; color?: string }) => (
  <span className="block h-2 w-full overflow-hidden rounded-full bg-black/10"><motion.span className="block h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} transition={{ duration: 0.7, ease: "easeOut" }} /></span>
);

// PAGE 14 — Profile
export default function Profile() {
  const { user, stats, updateUser, syncBadges } = useApp();
  const rows = useMyBadges();
  const badge = useEquippedBadge();
  const frameId = useEquippedFrame();
  const rank = useMyRank();
  const [open, setOpen] = useState<Tab | null>("badges");
  const [edit, setEdit] = useState(false);
  const [showPic, setShowPic] = useState(true);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [av, setAv] = useState<AvatarSpec>({ emoji: "😎", color: "brand" });
  const [photoErr, setPhotoErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [badgeSel, setBadgeSel] = useState<BadgeRow | null>(null);
  const [frameSel, setFrameSel] = useState<Frame | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => { syncBadges(); }, [syncBadges]); // award anything the admin added since the last game
  if (!user) return null;

  const toggle = (t: Tab) => {
    const next = open === t ? null : t; setOpen(next);
    if (next) window.setTimeout(() => document.getElementById(`sec-${next}`)?.scrollIntoView({ behavior: document.documentElement.classList.contains("reduce-motion") ? "auto" : "smooth", block: "start" }), 120);
  };
  const openEdit = () => { setShowPic(user.showAvatar !== false); setName(user.username); setBio(user.bio); setAv(user.avatar); setPhotoErr(""); setEdit(true); };
  const pickPhoto = async (f?: File | null) => {
    if (!f) return; setBusy(true); setPhotoErr("");
    try { const photo = await processAvatarPhoto(f); setAv((a) => ({ ...a, photo })); } catch (e) { setPhotoErr(e instanceof Error ? e.message : "That photo couldn't be used."); }
    setBusy(false); if (file.current) file.current.value = "";
  };

  const favs = user.favourites.map(gameById).filter(Boolean);
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  const earned = rows.filter((r) => r.earned).length;
  const sortedRows = [...rows].sort((a, b) => Number(b.earned) - Number(a.earned) || b.def.level - a.def.level);
  const top = Object.entries(stats.perGame).map(([id, s]) => ({ g: gameById(id), ...s })).filter((x) => x.g).sort((a, b) => b.played - a.played).slice(0, 5);
  const frameStates = FRAMES.map((f) => ({ f, st: frameState(f, stats, rank, user.giftFrames) }));
  const unlockedFrames = frameStates.filter((x) => x.st.unlocked).length;
  const tiles = [
    { l: "Games played", v: stats.played, bg: "#E4EEFF" }, { l: "Wins", v: stats.wins, bg: "#D9FAF6" },
    { l: "Win rate", v: `${winRate}%`, bg: "#FFEEDB" }, { l: "Badges", v: `${earned}/${rows.length}`, bg: "#FFF6CC" },
  ];
  const selMetric = badgeSel ? METRICS.find((m) => m.id === badgeSel.def.metric) : undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-6 md:space-y-8">
      <section className="relative overflow-hidden rounded-[32px] bg-soft p-6 pt-8 text-center md:p-10">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-brand/50 blur-3xl" aria-hidden />
        <div className="absolute right-4 top-4 flex gap-1"><IconButton label="Edit profile" onClick={openEdit} className="bg-white shadow-card"><Pencil className="h-5 w-5" /></IconButton><Link href="/settings" aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card transition active:scale-95"><Cog className="h-5 w-5" /></Link></div>
        <div className="relative grid place-items-center pt-3">
          <div className="relative"><Avatar avatar={user.avatar} size={124} frame={frameId} badge={badge} ring />
            <button onClick={openEdit} aria-label="Change profile picture" className="absolute -bottom-1 -left-1 grid h-10 w-10 place-items-center rounded-full bg-ink text-white shadow-card ring-2 ring-white transition active:scale-90"><Camera className="h-5 w-5" aria-hidden /></button></div>
        </div>
        <h1 className="relative mt-5 text-[30px] font-extrabold md:text-[34px]">{user.username}{user.tick && <Tick size={26} className="ml-1.5" />}</h1>
        {user.uid ? <button onClick={() => { void navigator.clipboard?.writeText(fmtUid(user.uid)); toast("Your player ID is copied", "📋"); }} aria-label="Copy my player ID" className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold shadow-card transition active:scale-95">ID <span className="font-mono">{fmtUid(user.uid)}</span><Copy className="h-3.5 w-3.5 text-ink2" aria-hidden /></button> : null}
        {badge && <p className="relative mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[13px] font-extrabold shadow-card"><span className="emoji">{badge.symbol}</span>{badge.name} · {TIERS[badge.tier].label} {badge.level}</p>}
        <p className="relative mx-auto mt-2 max-w-sm text-[15px] text-ink2">{user.bio}</p>
        <p className="relative mt-2 text-[13px] font-semibold text-ink2">Joined {formatDate(user.joined)}</p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => <div key={t.l} className="rounded-[24px] p-4" style={{ background: t.bg }}><p className="font-mono text-[28px] font-bold">{t.v}</p><p className="text-[13px] font-bold text-ink/70">{t.l}</p></div>)}
      </section>

      <div className="space-y-3">
        <Accordion id="badges" open={open} onToggle={() => toggle("badges")} icon={<Award className="h-6 w-6 text-orange" aria-hidden />} title="Achievements" meta={`${earned} of ${rows.length} badges earned`}>
          {rows.length === 0 ? <p className="rounded-2xl bg-white p-4 text-[14px] text-ink2">No badges yet — check back soon.</p> : (
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {sortedRows.map((r, i) => (
                <motion.li key={r.def.id} {...pop(i)}>
                  <button onClick={() => setBadgeSel(r)} className={cn("flex h-full w-full flex-col items-center gap-2 rounded-[20px] bg-white p-3 text-center shadow-card transition active:scale-95", badge?.id === r.def.id && "ring-2 ring-brand")}>
                    <BadgeIcon def={r.def} size={62} locked={!r.earned} />
                    <span className="text-[12.5px] font-extrabold leading-tight">{r.def.name}</span>
                    {r.earned ? <span className="text-[11px] font-bold text-ink2">{TIERS[r.def.tier].label} {r.def.level}</span> : <span className="w-full"><Bar value={r.progress} max={r.def.target} /><span className="mt-1 block text-[11px] font-bold text-ink2">{r.progress}/{r.def.target}</span></span>}
                  </button>
                </motion.li>
              ))}
            </ul>
          )}
        </Accordion>

        <Accordion id="frames" open={open} onToggle={() => toggle("frames")} icon={<FrameIcon className="h-6 w-6 text-violet" aria-hidden />} title="Frames" meta={`${unlockedFrames} of ${FRAMES.length} unlocked`}>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            <motion.li {...pop(0)}><button onClick={() => updateUser({ frame: "none" })} className={cn("flex h-full w-full flex-col items-center gap-2 rounded-[20px] bg-white p-3 text-center shadow-card active:scale-95", frameId === null && "ring-2 ring-brand")}><Avatar avatar={user.avatar} size={58} /><span className="text-[12.5px] font-extrabold">No frame</span><span className="text-[11px] font-bold text-ink2">{frameId === null ? "Equipped" : "Tap to use"}</span></button></motion.li>
            {frameStates.map(({ f, st }, i) => (
              <motion.li key={f.id} {...pop(i + 1)}>
                <button onClick={() => setFrameSel(f)} className={cn("relative flex h-full w-full flex-col items-center gap-2 rounded-[20px] bg-white p-3 text-center shadow-card transition active:scale-95", frameId === f.id && "ring-2 ring-brand")}>
                  <span className={cn(!st.unlocked && "opacity-50 grayscale")}><Avatar avatar={user.avatar} size={58} frame={f.id} /></span>
                  {!st.unlocked && <Lock className="absolute right-2 top-2 h-4 w-4 text-ink2" aria-hidden />}
                  <span className="text-[12.5px] font-extrabold">{f.name}</span>
                  {st.unlocked ? <span className="text-[11px] font-bold text-ink2">{frameId === f.id ? "Equipped" : "Unlocked"}</span> : <span className="w-full"><Bar value={st.value} max={st.need} color={f.c[0]} /><span className="mt-1 block text-[11px] font-bold text-ink2">{f.kind === "rank" ? "Top 10" : `${st.value}/${st.need}`}</span></span>}
                </button>
              </motion.li>
            ))}
          </ul>
        </Accordion>

        <Accordion id="top" open={open} onToggle={() => toggle("top")} icon={<Gamepad2 className="h-6 w-6 text-blue" aria-hidden />} title="Top playing games" meta={top.length ? `Your #1 is ${top[0].g!.title}` : "Play a game to fill this in"}>
          {top.length === 0 ? <div className="rounded-2xl bg-white p-4"><p className="text-[14px] text-ink2">Nothing here yet.</p><LinkButton href="/games" size="sm" className="mt-3">Play a game</LinkButton></div> : (
            <ul className="space-y-2">{top.map((x, i) => (
              <motion.li key={x.g!.id} {...pop(i)} className="flex items-center gap-3 rounded-[20px] bg-white p-3 shadow-card">
                <span className="w-6 text-center font-mono text-[16px] font-bold text-ink2">{i + 1}</span>
                <GameIcon game={x.g!} size={46} className="bg-soft" />
                <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{x.g!.title}</p><Bar value={x.played} max={top[0].played} color={ACCENTS[x.g!.color].solid} /><p className="mt-1 text-[12px] text-ink2">{x.played} plays · {x.wins} wins · best {x.best}</p></div>
              </motion.li>))}</ul>
          )}
        </Accordion>

        <Accordion id="recent" open={open} onToggle={() => toggle("recent")} icon={<History className="h-6 w-6 text-coral" aria-hidden />} title="Recent game history" meta={stats.recent.length ? `Last played ${timeAgo(stats.recent[0].at)}` : "No games yet"}>
          {stats.recent.length === 0 ? <div className="rounded-2xl bg-white p-4"><p className="text-[14px] text-ink2">No games yet.</p><LinkButton href="/games" size="sm" className="mt-3">Play your first game</LinkButton></div> : (
            <ul className="space-y-2">{stats.recent.slice(0, 10).map((r, i) => { const g = gameById(r.gameId); if (!g) return null; return (
              <motion.li key={i} {...pop(i)} className="flex items-center gap-3 rounded-[20px] bg-white p-3 shadow-card"><GameIcon game={g} size={44} className="bg-soft" />
                <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{g.title}</p><p className="text-[13px] text-ink2">{timeAgo(r.at)} · {r.players} players</p></div>
                <span className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[13px] font-extrabold">{r.rank === 1 && <Trophy className="h-3.5 w-3.5 text-orange" aria-hidden />}#{r.rank} · {r.score} pts</span></motion.li>); })}</ul>
          )}
        </Accordion>
      </div>

      <section>
        <SectionHeader title="Favourite games" />
        {favs.length === 0 ? <p className="rounded-card bg-soft p-5 text-ink2">Tap the heart on any game to pin it here.</p> : (
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">{favs.map((g) => g && (
            <Link key={g.id} href={`/games/${g.id}`} className="w-[150px] shrink-0 rounded-[22px] bg-white p-2 ring-1 ring-line/70 active:scale-95"><GameArt game={g} ratio="1/1" compact rounded="rounded-[17px]" /><p className="truncate px-1 pb-1 pt-2 text-[14px] font-extrabold">{g.title}</p></Link>))}</div>
        )}
      </section>

      {/* badge details */}
      <Modal open={!!badgeSel} onClose={() => setBadgeSel(null)} title={badgeSel?.def.name}>
        {badgeSel && (
          <div className="text-center">
            <div className="mb-3 grid place-items-center"><BadgeIcon def={badgeSel.def} size={120} locked={!badgeSel.earned} /></div>
            <p className="inline-block rounded-full bg-soft px-3 py-1 text-[13px] font-extrabold">{TIERS[badgeSel.def.tier].label} {badgeSel.def.level}</p>
            <p className="mt-3 text-[13px] font-extrabold uppercase tracking-wide text-ink2">Mission</p>
            <p className="text-[16px] font-bold">{badgeSel.def.mission}</p>
            <div className="mx-auto mt-3 max-w-xs"><Bar value={badgeSel.progress} max={badgeSel.def.target} /><p className="mt-1 text-[13px] font-bold text-ink2">{badgeSel.progress} / {badgeSel.def.target} {selMetric?.unit}</p></div>
            {badgeSel.def.reward && <p className="mt-3 rounded-2xl bg-brand-tint p-3 text-[14px] font-bold">🎁 Reward: {badgeSel.def.reward}{badgeSel.def.bonus ? ` (+${badgeSel.def.bonus} points)` : ""}</p>}
            {badgeSel.earned
              ? <><p className="mt-3 text-[13px] text-ink2">{badgeSel.at ? `Earned ${formatDate(new Date(badgeSel.at).toISOString())}` : "Earned"}</p>
                  <Button full size="lg" className="mt-4" onClick={() => { updateUser({ badge: badge?.id === badgeSel.def.id ? undefined : badgeSel.def.id }); setBadgeSel(null); }}>{badge?.id === badgeSel.def.id ? "Remove from my picture" : "Show on my picture"}</Button></>
              : <p className="mt-3 text-[13px] font-semibold text-ink2">Complete the mission to unlock this badge.</p>}
          </div>
        )}
      </Modal>

      {/* frame details */}
      <Modal open={!!frameSel} onClose={() => setFrameSel(null)} title={frameSel ? `${frameSel.name} frame` : undefined}>
        {frameSel && (() => { const st = frameState(frameSel, stats, rank, user.giftFrames); return (
          <div className="text-center">
            <div className="mb-4 grid place-items-center pt-4"><Avatar avatar={user.avatar} size={128} frame={frameSel.id} /></div>
            <p className="text-[16px] font-bold">{frameSel.blurb}</p>
            <div className="mx-auto mt-3 max-w-xs"><Bar value={st.value} max={st.need} color={frameSel.c[0]} /><p className="mt-1 text-[13px] font-bold text-ink2">{st.label}</p></div>
            <Button full size="lg" className="mt-5" disabled={!st.unlocked} onClick={() => { updateUser({ frame: frameSel.id }); setFrameSel(null); }}>{st.unlocked ? (frameId === frameSel.id ? "Equipped" : "Use this frame") : "Locked"}</Button>
          </div>); })()}
      </Modal>

      {/* edit profile (photo from gallery) */}
      <Modal open={edit} onClose={() => setEdit(false)} title="Edit profile">
        <div className="mb-3 grid place-items-center"><Avatar avatar={av} size={96} ring /></div>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Choose a profile photo from your gallery" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
        <div className="mb-3 flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="soft" loading={busy} icon={<ImagePlus className="h-4 w-4" aria-hidden />} onClick={() => file.current?.click()}>Choose from gallery</Button>
          {av.photo && <Button size="sm" variant="soft" icon={<Trash2 className="h-4 w-4" aria-hidden />} onClick={() => setAv({ emoji: av.emoji, color: av.color })}>Remove photo</Button>}
        </div>
        {photoErr && <p role="alert" className="mb-3 rounded-2xl bg-coral-tint p-3 text-center text-[13.5px] font-semibold text-[#D6343C]">{photoErr}</p>}
        <p className="mb-2 text-center text-[12.5px] font-bold text-ink2">…or pick an emoji</p>
        <div className="mb-3 grid grid-cols-8 gap-1.5">{AVATAR_EMOJIS.map((e) => <button key={e} aria-label={e} onClick={() => setAv({ emoji: e, color: av.color })} className={cn("emoji grid aspect-square place-items-center rounded-xl text-[20px]", !av.photo && av.emoji === e ? "bg-ink/10 ring-2 ring-ink" : "bg-surface")}>{e}</button>)}</div>
        <div className="mb-5 flex justify-center gap-3">{AVATAR_COLORS.map((c) => <button key={c} aria-label={c} onClick={() => setAv({ ...av, color: c })} className={cn("h-8 w-8 rounded-full", av.color === c && "ring-2 ring-ink ring-offset-2")} style={{ background: ACCENTS[c].solid }} />)}</div>
        <div className="space-y-3">
          <Field label="Username"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={16} /></Field>
          <Field label="Bio" hint={`${bio.length}/80`}><textarea className={cn(inputCls, "h-24 resize-none py-3")} value={bio} onChange={(e) => setBio(e.target.value.slice(0, 80))} /></Field>
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-soft p-3">
          <div className="min-w-0 flex-1"><p className="text-[14px] font-extrabold">Show my picture on the leaderboard</p><p className="text-[12.5px] text-ink2">{showPic ? "Other players see your picture." : "Other players see a plain icon instead."} Your username always shows.</p></div>
          <Toggle checked={showPic} onChange={setShowPic} label="Show my profile picture to other players" />
        </div>
        <Button full size="lg" className="mt-5" disabled={name.trim().length < 3} onClick={() => { updateUser({ username: name.trim(), bio: bio.trim(), avatar: av, showAvatar: showPic }); setEdit(false); }}>Save changes</Button>
      </Modal>
    </div>
  );
}
