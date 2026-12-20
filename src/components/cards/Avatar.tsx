import { ACCENTS } from "@/config/theme";
import type { AvatarSpec } from "@/types";
import { cn } from "@/lib/utils";

export function Avatar({ avatar, size = 44, online, className, ring }: { avatar: AvatarSpec; size?: number; online?: boolean; className?: string; ring?: boolean }) {
  const c = ACCENTS[avatar.color] ?? ACCENTS.brand;
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center rounded-full", ring && "ring-2 ring-white shadow-card", className)}
      style={{ width: size, height: size, background: `radial-gradient(circle at 30% 25%, #fff 0%, ${c.tint} 55%, ${c.solid}55 100%)` }}
      aria-hidden
    >
      <span className="emoji" style={{ fontSize: size * 0.54 }}>{avatar.emoji}</span>
      {online !== undefined && (
        <span
          className={cn("absolute bottom-0 right-0 rounded-full border-2 border-white", online ? "bg-[#2fd36b]" : "bg-[#c4c9d1]")}
          style={{ width: Math.max(10, size * 0.26), height: Math.max(10, size * 0.26) }}
        />
      )}
    </span>
  );
}
