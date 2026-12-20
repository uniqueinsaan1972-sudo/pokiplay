"use client";
import { useEffect, useRef } from "react";

const COLORS = ["#17D4C0", "#4388FF", "#FF6B72", "#FF9C43", "#9875FF", "#FFD60A"];

export function Confetti({ run = true, duration = 3200 }: { run?: boolean; duration?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion")) return;
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    resize();
    const N = innerWidth < 500 ? 90 : 160;
    const ps = Array.from({ length: N }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      s: Math.random() * 8 + 5, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, c: COLORS[Math.floor(Math.random() * COLORS.length)], round: Math.random() > 0.6,
    }));
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const el = t - start;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((p) => {
        p.vy += 0.38; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x * dpr, p.y * dpr); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - el / duration); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, (p.s * dpr) / 2, 0, 7); ctx.fill(); } else ctx.fillRect((-p.s * dpr) / 2, (-p.s * dpr) / 3, p.s * dpr, (p.s * dpr) * 0.6);
        ctx.restore();
      });
      if (el < duration) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, duration]);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[90] h-full w-full" aria-hidden />;
}
