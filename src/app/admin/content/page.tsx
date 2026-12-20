"use client";
import { GameIcon } from "@/components/cards/GameIcon";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Upload } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { GAMES } from "@/config/games";
import { SOUND_IDS, EMOTION_IDS } from "@/config/content-defaults";
import { importOverrides, isOverridden, readOverrides, useContent, type ContentKey } from "@/lib/content";
import { logAudit } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { FilterEditor, LettersEditor, PairList, RiddleEditor, RulesEditor, StringList, ToggleSet, TuneEditor } from "@/features/admin/ContentEditors";
import { Badge, PageTitle } from "@/features/admin/ui";
import { ArtEditor } from "@/features/admin/ArtEditor";
import { download } from "@/features/admin/util";

const KEYS: Record<string, ContentKey[]> = {
  "finger-picker": ["dares"], "ai-voice-copy": ["phrases"], "reverse-audio": ["tunes"], "count-action": ["rules"], "word-chain": ["starters", "rules"],
  "camera-filter": ["faces", "filters", "stickers"], "number-battle": ["rules"], "emoji-decoder": ["puzzles", "rules"], "memory-master": [], "sound-detective": ["soundsOff"],
  "tongue-twister": ["twisters"], "act-guess": ["words", "rules"], "reaction-race": [], mystery: ["riddles", "rules"], "emotion-voice": ["lines", "emotionsOff"], "category-rush": ["cats", "letters", "rules"], "reverse-relay": ["relay"],
};

function Editors({ id }: { id: string }) {
  switch (id) {
    case "finger-picker": return <StringList k="dares" title="Dares" hint="Shown to the player the fingers pick." placeholder="Do ten jumping jacks…" />;
    case "reverse-relay": return <StringList k="relay" title="Idea lines" hint="Suggested short lines players can record (any language). Players can also say anything they like." placeholder="Aaj chai mein cheeni kam hai" />;
    case "ai-voice-copy": return <StringList k="phrases" title="Phrases to copy" hint="Short sentences players must repeat in a funny voice." />;
    case "reverse-audio": return <TuneEditor />;
    case "count-action": return <RulesEditor keys={["clapEvery", "jumpEvery", "countSeconds"]} title="Count & Action rules" />;
    case "word-chain": return <><StringList k="starters" title="Starting words" hint="The word that kicks off each chain." /><RulesEditor keys={["chainSeconds"]} title="Timer" /></>;
    case "camera-filter": return <><StringList k="faces" title="Face emoji" hint="Emoji shown as the player's face if the camera is off." /><FilterEditor /><StringList k="stickers" title="Stickers" hint="Emoji stickers players can add." /></>;
    case "number-battle": return <RulesEditor keys={["battleSeconds"]} title="Timer" />;
    case "emoji-decoder": return <><PairList k="puzzles" title="Emoji puzzles" hint="Emoji on the left, the answer on the right." aLabel="Emoji" bLabel="Answer" aClass="emoji" /><RulesEditor keys={["decoderSeconds"]} title="Timer" /></>;
    case "sound-detective": return <ToggleSet k="soundsOff" title="Sounds" hint="These sounds are generated in code — you can switch them on or off." items={SOUND_IDS.map((s) => ({ id: s, label: s }))} minOn={4} />;
    case "tongue-twister": return <StringList k="twisters" title="Tongue twisters" hint="Players read these aloud, as fast as they can, without slipping." placeholder="She sells seashells by the seashore…" />;
    case "act-guess": return <><PairList k="words" title="Things to act out" hint="Word on the left, emoji hint on the right." aLabel="Word" bLabel="Emoji" /><RulesEditor keys={["actSeconds"]} title="Timer" /></>;
    case "mystery": return <><RiddleEditor /><RulesEditor keys={["mysterySeconds"]} title="Timer" /></>;
    case "emotion-voice": return <><StringList k="lines" title="Lines to say" hint="Players say these with a chosen emotion." /><ToggleSet k="emotionsOff" title="Emotions" hint="Switch emotions on or off." items={EMOTION_IDS} minOn={1} /></>;
    case "category-rush": return <><PairList k="cats" title="Categories" hint="Category name on the left, emoji on the right." aLabel="Category" bLabel="Emoji" /><LettersEditor /><RulesEditor keys={["rushSeconds"]} title="Timer" /></>;
    default: return null;
  }
}

export default function ContentPage() {
  useContent();
  const [sel, setSel] = useState("reverse-audio");
  const file = useRef<HTMLInputElement>(null);
  const g = GAMES.find((x) => x.id === sel)!;
  const customised = (id: string) => (KEYS[id] ?? []).some((k) => isOverridden(k));
  const exportAll = () => { download("pokiplay-content.json", JSON.stringify(readOverrides(), null, 2), "application/json"); logAudit("Exported content", "all", ""); };
  const onImport = async (f?: File) => {
    if (!f) return;
    const r = importOverrides(await f.text());
    if (!r.ok) return toast("That file isn't valid JSON", "⚠️");
    logAudit("Imported content", "all", `${r.applied.length} applied, ${r.skipped.length} skipped`);
    toast(`Imported ${r.applied.length} list(s)${r.skipped.length ? `, skipped ${r.skipped.length} invalid` : ""}`, "📥");
    if (file.current) file.current.value = "";
  };
  return (
    <div>
      <PageTitle title="Game content" sub="Everything players see in the games: tongue twisters, reverse-audio tunes, dares, riddles, timers and more. Saved changes go live instantly." action={
        <div className="flex gap-2"><input ref={file} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          <Button variant="soft" size="sm" icon={<Upload className="h-4 w-4" />} onClick={() => file.current?.click()}>Import</Button>
          <Button variant="soft" size="sm" icon={<Download className="h-4 w-4" />} onClick={exportAll}>Export</Button></div>} />
      <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <label className="mb-3 block lg:hidden"><span className="sr-only">Choose a game</span>
            <select className="h-12 w-full rounded-2xl border border-line bg-white px-4 font-bold" value={sel} onChange={(e) => setSel(e.target.value)}>{GAMES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
          <ul className="hidden max-h-[calc(100dvh-8rem)] space-y-1 overflow-y-auto rounded-[22px] border border-line bg-white p-2 lg:block">
            {GAMES.map((x) => (
              <li key={x.id}><button onClick={() => setSel(x.id)} aria-current={sel === x.id} className={cn("flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition", sel === x.id ? "bg-ink text-white" : "hover:bg-surface")}>
                <GameIcon game={x} size={28} rounded="rounded-lg" /><span className="flex-1 truncate text-[14.5px] font-bold">{x.title}</span>
                {customised(x.id) && <span className="h-2 w-2 rounded-full bg-brand" title="Customised" />}</button></li>))}
          </ul>
        </div>
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-[22px] border border-line bg-white p-4"><GameIcon game={g} size={52} rounded="rounded-2xl" className="bg-soft" />
            <div className="min-w-0 flex-1"><h2 className="text-[20px] font-extrabold">{g.title}</h2><p className="text-[14px] text-ink2">{g.tagline}</p></div>
            <Link href={`/games/${g.id}`} target="_blank" className="inline-flex items-center gap-1.5 text-[14px] font-bold text-ink2 hover:text-ink">Preview <ExternalLink className="h-4 w-4" aria-hidden /></Link></div>
          <ArtEditor game={g} />
          {(KEYS[sel] ?? []).length === 0 ? <div className="rounded-[22px] border border-dashed border-line bg-white p-8 text-center"><p className="font-extrabold">Nothing to edit here</p><p className="mt-1 text-[14px] text-ink2">{g.title} generates everything on its own, so there's no data to manage. You can still switch it on or off under <Link className="font-bold underline" href="/admin/games">Games</Link>.</p><Badge className="mt-3" tone="brand">Auto-generated</Badge></div> : <Editors id={sel} />}
        </div>
      </div>
    </div>
  );
}
