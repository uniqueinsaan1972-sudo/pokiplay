import type { ReactNode } from "react";
import type { Frame } from "@/config/frames";
import { cn } from "@/lib/utils";

/** Round avatar frame. `children` receives the pixel size available inside the ring, so the total stays `size`. */
export function FrameRing({ frame, size, children }: { frame: Frame; size: number; children: (inner: number) => ReactNode }) {
  const pad = Math.max(3, Math.round(size * 0.075));
  const inner = size - pad * 2;
  const [a, b, c] = frame.c;
  const fx = Math.max(12, Math.round(size * 0.26));
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, boxShadow: `0 0 ${Math.round(size * 0.22)}px ${frame.glow}` }}>
      <span className="absolute inset-0 overflow-hidden rounded-full" aria-hidden>
        <span className={cn("absolute -inset-[35%]", frame.anim && "frame-spin")} style={{ background: `conic-gradient(from 0deg, ${a}, ${b}, ${c}, ${b}, ${a})` }} />
      </span>
      <span className="relative grid place-items-center rounded-full bg-white" style={{ width: inner, height: inner }}>{children(inner - 4)}</span>
      {frame.fx === "crown" && <span className="emoji absolute left-1/2 -translate-x-1/2" style={{ top: -fx * 0.85, fontSize: fx }} aria-hidden>👑</span>}
      {frame.fx === "sparkle" && <><span className="emoji absolute" style={{ right: -fx * 0.15, top: -fx * 0.15, fontSize: fx * 0.8 }} aria-hidden>✨</span><span className="emoji absolute" style={{ left: -fx * 0.1, bottom: fx * 0.1, fontSize: fx * 0.55 }} aria-hidden>✨</span></>}
      {frame.fx === "fire" && <span className="emoji absolute" style={{ left: -fx * 0.2, top: -fx * 0.25, fontSize: fx * 0.9 }} aria-hidden>🔥</span>}
    </span>
  );
}
