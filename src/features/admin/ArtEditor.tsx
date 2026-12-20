"use client";
import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { GameArt } from "@/components/cards/GameArt";
import { useContent } from "@/lib/content";
import { removeGameArt, saveGameArt } from "@/lib/game-art";
import { isSupabaseConfigured } from "@/lib/supabase";
import { logAudit } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { GameMeta } from "@/types";
import { Badge, Card } from "./ui";

/** Upload a picture for one game. It replaces the emoji artwork everywhere (library, game page, rooms, profile). */
export function ArtEditor({ game }: { game: GameMeta }) {
  const art = useContent().art[game.id];
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");

  const upload = async (f?: File | null) => {
    if (!f || busy) return;
    setBusy(true); setErr("");
    const r = await saveGameArt(game.id, f);
    setBusy(false); if (input.current) input.current.value = "";
    if (!r.ok) { setErr(r.error); return; }
    logAudit("Changed game image", game.id, "Uploaded"); toast("Image saved — live in the app now", "🖼️");
  };
  const remove = async () => {
    const r = await removeGameArt(game.id);
    if (!r.ok) { setErr(r.error); return; }
    logAudit("Changed game image", game.id, "Removed — emoji artwork restored"); toast("Back to the emoji artwork", "↩️");
  };

  return (
    <Card title="Game image" action={<Badge tone={art ? "brand" : "gray"}>{art ? "Using your image" : "Using emoji artwork"}</Badge>}>
      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void upload(e.dataTransfer.files?.[0]); }}
          className={cn("rounded-[20px] border-2 border-dashed p-2 transition", over ? "border-[#17D4C0] bg-brand-tint" : "border-line")}>
          <GameArt game={game} ratio="16/10" rounded="rounded-[16px]" />
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <p className="text-[12.5px] font-bold text-ink2">Square preview</p>
          <GameArt game={game} ratio="1/1" className="w-24" rounded="rounded-[16px]" compact />
        </div>
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={`Upload an image for ${game.title}`} onChange={(e) => void upload(e.target.files?.[0])} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="dark" loading={busy} icon={<ImagePlus className="h-4 w-4" aria-hidden />} onClick={() => input.current?.click()}>{art ? "Replace image" : "Upload image"}</Button>
        {art && <Button variant="danger" icon={<Trash2 className="h-4 w-4" aria-hidden />} onClick={remove}>Use emoji again</Button>}
        <span className="text-[13px] text-ink2">…or drag a picture onto the preview.</span>
      </div>
      {err && <p role="alert" className="mt-3 rounded-2xl bg-coral-tint p-3 text-[13.5px] font-semibold text-[#D6343C]">{err}</p>}
      <ul className="mt-4 space-y-1 text-[13.5px] text-ink2">
        <li>• Best size <b className="text-ink">1600 × 1000 px (16:10)</b>. PNG, JPG or WebP, up to 10 MB — it is resized and compressed automatically.</li>
        <li>• Keep the main subject in the centre: cards also show it as a square and 4:3 crop (see the square preview).</li>
        <li>• Use your own artwork or images you have the right to use.</li>
        <li className={cn(!isSupabaseConfigured && "font-semibold text-[#B25E00]")}>• {isSupabaseConfigured ? "Stored online in Supabase Storage — every player sees it." : "Demo Mode: saved in this browser only. Connect Supabase so every player sees your images."}</li>
      </ul>
    </Card>
  );
}
