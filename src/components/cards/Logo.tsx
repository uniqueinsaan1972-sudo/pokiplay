import { cn } from "@/lib/utils";

/**
 * PLACEHOLDER brand mark. Swap the contents of <LogoMark/> with the official POKIPLAY symbol
 * (SVG) — every screen uses this single component, so nothing else needs to change.
 */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="POKIPLAY">
      <rect width="64" height="64" rx="20" fill="#B9F500" />
      <rect x="2" y="2" width="60" height="60" rx="18" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" />
      <path d="M25 18.5c0-2 2.2-3.2 3.9-2.1l17 11.4c1.5 1 1.5 3.2 0 4.2l-17 11.4c-1.7 1.1-3.9-.1-3.9-2.1v-22.8Z" fill="#17191D" />
      <circle cx="17" cy="45" r="4.5" fill="#17191D" />
    </svg>
  );
}

export function Logo({ size = 36, className, text = true }: { size?: number; className?: string; text?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      {text && <span className="font-heading text-[20px] font-extrabold tracking-tight">POKIPLAY</span>}
    </span>
  );
}
