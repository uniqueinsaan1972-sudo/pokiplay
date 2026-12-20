"use client";
import { useState } from "react";
import { notFound, useParams } from "next/navigation";
import { Camera, Clock, Heart, Mic, Play, Users, Volume2 } from "lucide-react";
import { motion } from "framer-motion";
import { GameArt } from "@/components/cards/GameArt";
import { Button, LinkButton } from "@/components/buttons/Button";
import { PageHeading } from "@/components/layout/AppShell";
import { PlayerSetupModal } from "@/features/players/PlayerSetupModal";
import { ACCENTS } from "@/config/theme";
import { gameById } from "@/config/games";
import { useContent } from "@/lib/content";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const PERM = {
  mic: { Icon: Mic, label: "Microphone", why: "Scores your voice on-device. A manual option is always available." },
  camera: { Icon: Camera, label: "Camera", why: "Shows your face with a filter. Nothing is uploaded." },
  audio: { Icon: Volume2, label: "Sound", why: "Turn your volume up and unmute your phone." },
} as const;

// PAGE 06 — Game details
export default function GameDetails() {
  const { id } = useParams<{ id: string }>();
  const game = gameById(id);
  const { user, toggleFavourite, stats } = useApp();
  const [open, setOpen] = useState(false);
  const content = useContent();
  if (!game) notFound();
  if (content.disabledGames.includes(game.id)) return (
    <div className="mx-auto max-w-md py-16 text-center"><div className="emoji text-[56px]">🚧</div><h1 className="mt-3 font-display text-[24px] font-extrabold">{game.title} is taking a break</h1>
      <p className="mt-2 text-ink2">This game is temporarily unavailable. Pick another one while we fix it up.</p><div className="mt-5"><LinkButton href="/games">Browse games</LinkButton></div></div>
  );
  const c = ACCENTS[game.color];
  const fav = user?.favourites.includes(game.id);
  const s = stats.perGame[game.id];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading title="" back />
      <div className="-mt-12 overflow-hidden rounded-[32px] p-3" style={{ background: c.tint }}>
        <div className="relative"><GameArt game={game} ratio="16/10" rounded="rounded-[26px]" />
          <button aria-label={fav ? "Remove from favourites" : "Add to favourites"} aria-pressed={fav} onClick={() => toggleFavourite(game.id)} className="glass absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full transition active:scale-90">
            <motion.span key={String(fav)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}><Heart className={cn("h-5 w-5", fav && "fill-coral text-coral")} /></motion.span>
          </button>
        </div>
      </div>

      <div className="mt-6 md:grid md:grid-cols-[1.3fr_1fr] md:gap-10">
        <div>
          <span className="rounded-full px-3 py-1 text-[12px] font-extrabold" style={{ background: c.tint, color: c.deep }}>{game.category} game</span>
          <h1 className="mt-3 text-[34px] font-extrabold leading-[1.05] md:text-[44px]">{game.title}</h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-ink2">{game.desc}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-[14px] font-bold"><Users className="h-4 w-4" aria-hidden />{game.min === game.max ? game.min : `${game.min}–${game.max}`} players</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-[14px] font-bold"><Clock className="h-4 w-4" aria-hidden />~{game.minutes} min</span>
            {s && <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-4 py-2 text-[14px] font-bold">Best {s.best} pts</span>}
          </div>

          <h2 className="mb-3 mt-8 text-[22px] font-extrabold">How to play</h2>
          <ol className="space-y-2.5">
            {game.howTo.map((t, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-soft p-3.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[14px] font-bold" style={{ background: c.solid, color: c.ink }}>{i + 1}</span>
                <span className="pt-1 text-[15px] leading-snug">{t}</span>
              </li>
            ))}
          </ol>
        </div>

        <aside className="mt-8 md:mt-0">
          <h2 className="mb-3 text-[22px] font-extrabold">You'll need</h2>
          {game.permissions.length === 0 ? (
            <p className="rounded-2xl bg-soft p-4 text-[14.5px] text-ink2">Nothing special — just your hands and your friends. <span className="emoji">🙌</span></p>
          ) : (
            <ul className="space-y-2.5">
              {game.permissions.map((p) => { const { Icon, label, why } = PERM[p]; return (
                <li key={p} className="flex gap-3 rounded-2xl bg-soft p-4"><Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /><div><p className="font-extrabold">{label}</p><p className="text-[13.5px] text-ink2">{why}</p></div></li>
              ); })}
            </ul>
          )}
          <div className="mt-6 grid gap-3">
            <Button size="lg" full onClick={() => setOpen(true)} icon={<Play className="h-5 w-5 fill-current" />}>Start Game</Button>
            <LinkButton href={`/room/create?game=${game.id}`} size="lg" variant="soft" full>Create a room with this game</LinkButton>
          </div>
        </aside>
      </div>
      <PlayerSetupModal game={game} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
