import { BadgeCheck } from "lucide-react";

/** The blue "verified player" tick, shown after a username. */
export function Tick({ size = 16, className }: { size?: number; className?: string }) {
  return <BadgeCheck width={size} height={size} fill="#1D9BF0" stroke="#fff" strokeWidth={2.2} className={`inline-block shrink-0 align-[-2px] ${className ?? ""}`} role="img" aria-label="Verified player" />;
}
