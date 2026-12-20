"use client";
import { useContent } from "@/lib/content";
import { cn } from "@/lib/utils";
import type { GameMeta } from "@/types";

/** Small square game icon: the admin-uploaded image if there is one, otherwise the emoji. */
export function GameIcon({ game, size = 44, className, rounded = "rounded-xl" }: { game: GameMeta; size?: number; className?: string; rounded?: string }) {
  const art = useContent().art[game.id];
  if (art) return <img src={art} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} className={cn("shrink-0 object-cover", rounded, className)} style={{ width: size, height: size }} />;
  return <span className={cn("emoji grid shrink-0 place-items-center", rounded, className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }} aria-hidden>{game.emoji}</span>;
}
