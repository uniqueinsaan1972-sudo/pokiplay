"use client";
import Link from "next/link";
import { Clock, Play, Users } from "lucide-react";
import { Emoji3D } from "@/components/cards/Emoji3D";
import { ACCENTS } from "@/config/theme";
import { useContent } from "@/lib/content";
import type { GameMeta } from "@/types";

const SPARKS = [{ l: "10%", t: "14%", s: 12 }, { l: "78%", t: "10%", s: 9 }, { l: "86%", t: "62%", s: 11 }, { l: "14%", t: "80%", s: 9 }];

/** Phone "Game of the day" card: colourful art on the left (curved edge), text and Play now on the right. */
export function GameOfDay({ game }: { game: GameMeta }) {
  const art = useContent().art[game.id];
  const c = ACCENTS[game.color];
  const grad = game.id === "act-guess" ? "linear-gradient(145deg,#FF5A78 0%,#E01E48 55%,#B3123A 100%)" : `linear-gradient(145deg, ${c.solid} 0%, ${c.deep} 100%)`;
  return (
    <Link href={`/games/${game.id}`} className="group relative block overflow-hidden rounded-[24px] bg-white shadow-[0_12px_32px_-16px_rgba(23,25,29,.3)] ring-1 ring-line/70 transition active:scale-[0.985]" aria-label={`Game of the day: ${game.title}`}>
      <div className="absolute inset-y-0 left-0 w-[46%] overflow-hidden rounded-r-[46px]" style={{ background: grad }} aria-hidden>
        <div className="absolute -left-6 -top-6 h-28 w-28 rounded-full bg-white/15 blur-xl" />
        {art ? <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" /> : game.id === "act-guess"
          ? <Emoji3D name="masks" size={158} anim="tilt" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[46%]" />
          : <span className="emoji absolute inset-0 grid place-items-center text-[76px] drop-shadow-[0_10px_10px_rgba(0,0,0,.25)]">{game.emoji}</span>}
        {!art && SPARKS.map((p, i) => <span key={i} className="absolute rounded-full bg-white/90" style={{ left: p.l, top: p.t, width: p.s / 2.4, height: p.s / 2.4, boxShadow: "0 0 8px 2px rgba(255,255,255,.7)" }} />)}
      </div>
      <div className="relative ml-[46%] flex min-h-[232px] flex-col justify-center gap-2 py-3.5 pl-3.5 pr-3.5">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#FFE3E8] px-2.5 py-1 text-[11.5px] font-extrabold text-[#C4163B]"><Emoji3D name="flame" size={14} />Game of the day</span>
        <h3 className="text-[22px] font-extrabold leading-[1.05]">{game.title}</h3>
        <p className="line-clamp-3 text-[12.5px] leading-snug text-ink2">{game.desc}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-semibold text-ink2">
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden />{game.min === game.max ? game.min : `${game.min}–${game.max}`} players</span>
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{game.minutes} min</span>
        </div>
        <span className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-[#14CDB9] px-4 text-[15px] font-extrabold text-ink shadow-[0_6px_0_#0DA394,0_12px_18px_-8px_rgba(15,168,152,.6),inset_0_1px_0_rgba(255,255,255,.5)] transition active:translate-y-[3px] active:shadow-[0_3px_0_#0DA394,0_6px_10px_-6px_rgba(15,168,152,.6)]"><Play className="h-4 w-4 fill-current" aria-hidden />Play now</span>
      </div>
    </Link>
  );
}
