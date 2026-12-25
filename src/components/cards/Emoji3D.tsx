"use client";
import { useEffect, useId, useRef, useState } from "react";
import { EMOJI3D_ART, type Emoji3DName } from "@/components/cards/emoji3d-art";
import { cn } from "@/lib/utils";

/**
 * Premium 3D-style game emoji (hand-drawn SVG: gradients, highlights, soft shadow). Scales crisply at any size.
 * Motion: `wave` on tap, `bounce` (trophy), `sparkle` (star), `tilt` (controller / tiles), `flicker` (flame, loops gently).
 * Pass `pulseKey` (e.g. the win count) to replay the animation whenever that value changes. Respects reduced motion.
 */
type Anim = "wave" | "bounce" | "tilt" | "sparkle" | "flicker" | "none";
const DEFAULT_ANIM: Partial<Record<Emoji3DName, Anim>> = { wave: "wave", trophy: "bounce", star: "sparkle", controller: "tilt", tileRed: "tilt", tileDoor: "tilt", flame: "flicker" };

export function Emoji3D({ name, size = 40, className, anim, pulseKey, tap = true, label }: { name: Emoji3DName; size?: number; className?: string; anim?: Anim; pulseKey?: string | number; tap?: boolean; label?: string }) {
  const art = EMOJI3D_ART[name];
  const uid = "e3" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const kind = anim ?? DEFAULT_ANIM[name] ?? "none";
  const [plays, setPlays] = useState(0);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (pulseKey !== undefined) setPlays((n) => n + 1); }, [pulseKey]);
  const [, , vw, vh] = art.viewBox.split(" ").map(Number);
  const once = kind !== "none" && kind !== "flicker" && plays > 0 ? `e3d-${kind}` : "";
  return (
    <span className={cn("inline-block shrink-0 select-none align-middle", className)} style={{ width: size, height: (size * vh) / vw }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      onPointerDown={tap && kind !== "none" && kind !== "flicker" ? () => setPlays((n) => n + 1) : undefined}>
      <span key={plays} className={cn("block h-full w-full", kind === "flicker" && "e3d-flicker", once)}>
        <svg viewBox={art.viewBox} width="100%" height="100%" focusable="false" aria-hidden dangerouslySetInnerHTML={{ __html: art.body.split("$ID").join(uid) }} />
      </span>
    </span>
  );
}
