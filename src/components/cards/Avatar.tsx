import { ACCENTS } from "@/config/theme";
import type { BadgeDef } from "@/config/badges";
import { frameById } from "@/config/frames";
import { BadgeIcon } from "@/components/cards/BadgeIcon";
import { FrameRing } from "@/components/cards/FrameRing";
import type { AvatarSpec } from "@/types";
import { cn } from "@/lib/utils";

/** Profile picture: a gallery photo or emoji, optional frame ring and a badge in the top-right corner. */
export function Avatar({ avatar, size = 44, online, className, ring, frame, badge }: { avatar: AvatarSpec; size?: number; online?: boolean; className?: string; ring?: boolean; frame?: string | null; badge?: Pick<BadgeDef, "symbol" | "tier" | "level" | "name"> | null }) {
  const c = ACCENTS[avatar.color] ?? ACCENTS.brand;
  const f = frameById(frame);
  const core = (px: number, withRing: boolean) => (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center rounded-full", withRing && "ring-2 ring-white shadow-card", className)}
      style={{ width: px, height: px, background: avatar.photo ? "#EEF1F4" : `radial-gradient(circle at 30% 25%, #fff 0%, ${c.tint} 55%, ${c.solid}55 100%)` }}
      aria-hidden
    >
      {avatar.photo
        ? <img src={avatar.photo} alt="" draggable={false} className="h-full w-full rounded-full object-cover" />
        : <span className="emoji" style={{ fontSize: px * 0.54 }}>{avatar.emoji}</span>}
      {online !== undefined && (
        <span className={cn("absolute bottom-0 right-0 rounded-full border-2 border-white", online ? "bg-[#2fd36b]" : "bg-[#c4c9d1]")} style={{ width: Math.max(10, px * 0.26), height: Math.max(10, px * 0.26) }} />
      )}
    </span>
  );
  const body = f ? <FrameRing frame={f} size={size}>{(inner) => core(inner, false)}</FrameRing> : core(size, !!ring);
  if (!badge) return body;
  const bs = Math.max(20, Math.round(size * 0.38));
  return (
    <span className="relative inline-block shrink-0 align-middle" style={{ width: size, height: size }}>
      {body}
      <span className="absolute z-10" style={{ right: -Math.round(size * 0.1), top: -Math.round(size * 0.1) }}><BadgeIcon def={badge} size={bs} compact /></span>
    </span>
  );
}
