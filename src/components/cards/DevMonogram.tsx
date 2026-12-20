/** Text monogram "U" for the developer card: aqua tile, drawn letter (no font needed), coral dot. */
export function DevMonogram({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Uniqueinsaan">
      <rect width="64" height="64" rx="20" fill="#17D4C0" />
      <path d="M21 16V35a11 11 0 0 0 22 0V16" fill="none" stroke="#17191D" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="47" cy="47" r="4.5" fill="#FF6B72" />
    </svg>
  );
}
