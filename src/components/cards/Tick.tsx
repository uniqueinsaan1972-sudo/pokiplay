import { Emoji3D } from "@/components/cards/Emoji3D";

/** The blue "verified player" badge shown after a username (glossy 3D seal). */
export function Tick({ size = 16, className }: { size?: number; className?: string }) {
  return <Emoji3D name="verified" size={size} anim="none" tap={false} label="Verified player" className={`align-[-3px] ${className ?? ""}`} />;
}
