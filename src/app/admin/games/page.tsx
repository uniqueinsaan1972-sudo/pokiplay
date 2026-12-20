"use client";
import { GameIcon } from "@/components/cards/GameIcon";
import React from "react";
import { Star } from "lucide-react";
import { Toggle } from "@/components/cards/ui";
import { GAMES } from "@/config/games";
import { setOverride, resetOverride, useContent } from "@/lib/content";
import { logAudit } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { Badge, Card, PageTitle } from "@/features/admin/ui";

export default function GamesAdmin() {
  const c = useContent();
  const off = c.disabledGames;
  const toggle = (id: string, enable: boolean, title: string) => {
    const next = enable ? off.filter((x) => x !== id) : [...off, id];
    if (!enable && c.featuredGame === id) resetOverride("featuredGame");
    if (next.length === 0) resetOverride("disabledGames");
    else if (!setOverride("disabledGames", next)) return toast("At least one game must stay on", "⚠️");
    logAudit(enable ? "Enabled game" : "Disabled game", id, title);
    toast(`${title} ${enable ? "is live" : "hidden from players"}`, enable ? "🟢" : "🚧");
  };
  const feature = (id: string, title: string) => {
    if (c.featuredGame === id) resetOverride("featuredGame"); else setOverride("featuredGame", id);
    logAudit("Set featured game", id, title); toast(c.featuredGame === id ? "Back to game of the day" : `${title} is featured`, "⭐");
  };
  return (
    <div>
      <PageTitle title="Games" sub="Switch games on or off for all players and choose the featured game on Home and the library. When no game is featured, a different one rotates in each day." />
      <Card>
        <ul className="divide-y divide-line">{GAMES.map((g) => { const on = !off.includes(g.id); return (
          <li key={g.id} className="flex flex-wrap items-center gap-3 py-3">
            <GameIcon game={g} size={48} rounded="rounded-2xl" className="bg-soft" />
            <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-2 font-extrabold">{g.title}{c.featuredGame === g.id && <Badge tone="orange"><Star className="h-3 w-3" aria-hidden />Featured</Badge>}{!on && <Badge tone="coral">Hidden</Badge>}</p><p className="truncate text-[13.5px] text-ink2">{g.category} · {g.min}–{g.max} players</p></div>
            <button disabled={!on} onClick={() => feature(g.id, g.title)} className="rounded-full bg-surface px-3.5 py-2 text-[13px] font-bold hover:bg-[#e8ebf0] disabled:opacity-40">{c.featuredGame === g.id ? "Unfeature" : "Feature"}</button>
            <Toggle label={`${g.title} enabled`} checked={on} onChange={(v) => toggle(g.id, v, g.title)} />
          </li>); })}</ul>
      </Card>
    </div>
  );
}
