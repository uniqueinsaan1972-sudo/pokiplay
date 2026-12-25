"use client";
import { useRef } from "react";

/** Long-press (≈0.5 s, finger stays put) or right-click. Spread the result onto the element; a normal tap still works. */
export function useLongPress(onLong: () => void, ms = 480) {
  const timer = useRef(0), fired = useRef(false), start = useRef<{ x: number; y: number } | null>(null);
  const clear = () => window.clearTimeout(timer.current);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      fired.current = false; start.current = { x: e.clientX, y: e.clientY }; clear();
      timer.current = window.setTimeout(() => { fired.current = true; try { navigator.vibrate?.(14); } catch { /* ignore */ } onLong(); }, ms);
    },
    onPointerMove: (e: React.PointerEvent) => { if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear(); },
    onPointerUp: clear, onPointerLeave: clear, onPointerCancel: clear,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); clear(); fired.current = true; onLong(); },
    onClickCapture: (e: React.MouseEvent) => { if (fired.current) { e.preventDefault(); e.stopPropagation(); fired.current = false; } },
    draggable: false as const,
    style: { WebkitTouchCallout: "none", userSelect: "none" } as React.CSSProperties,
  };
}
