import { useId } from "react";
import { Lock } from "lucide-react";
import { TIERS, type BadgeDef } from "@/config/badges";
import { cn } from "@/lib/utils";

/** Hexagon badge: tier colours, the admin-chosen symbol and the level number. */
export function BadgeIcon({ def, size = 64, locked, compact, className }: { def: Pick<BadgeDef, "symbol" | "tier" | "level" | "name">; size?: number; locked?: boolean; compact?: boolean; className?: string }) {
  const t = TIERS[def.tier] ?? TIERS.rookie;
  const gid = "bg" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }} role="img" aria-label={`${def.name}, ${t.label} ${def.level}${locked ? ", locked" : ""}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} className={cn(locked && "opacity-45 grayscale")} aria-hidden>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.a} /><stop offset="1" stopColor={t.b} /></linearGradient></defs>
        <polygon points="50,3 93,26 93,74 50,97 7,74 7,26" fill={`url(#${gid})`} stroke="#17191D" strokeWidth="5" strokeLinejoin="round" />
        <polygon points="50,14 83,32 83,68 50,86 17,68 17,32" fill="rgba(255,255,255,.22)" />
        <path d="M17 32L50 14L83 32L50 44Z" fill="rgba(255,255,255,.3)" />
      </svg>
      <span className={cn("emoji absolute inset-0 grid place-items-center", locked && "opacity-40 grayscale")} style={{ fontSize: size * 0.42 }} aria-hidden>{def.symbol}</span>
      {!compact && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border-2 border-white bg-ink px-1.5 text-[10px] font-extrabold leading-[14px] text-white" aria-hidden>{def.level}</span>}
      {locked && <Lock className="absolute -right-0.5 -top-0.5 rounded-full bg-white p-0.5 text-ink2 shadow-card" style={{ width: Math.max(14, size * 0.28), height: Math.max(14, size * 0.28) }} aria-hidden />}
    </span>
  );
}
