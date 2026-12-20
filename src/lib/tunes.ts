"use client";
import { getAudio } from "@/lib/sound";

/** Tune notation: space-separated "NOTE:beats", e.g. "C4:1 D4:1 E4:2 F#4:.5 Bb3:1". Octaves 2–6. */
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export type Note = { f: number; d: number };

export function parseTune(notation: string, beat = 0.36): Note[] | null {
  const parts = notation.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 80) return null;
  const out: Note[] = [];
  for (const p of parts) {
    const m = /^([A-G])(#|b)?([2-6]):(\d*\.?\d+)$/.exec(p);
    if (!m) return null;
    const beats = parseFloat(m[4]);
    if (!(beats > 0 && beats <= 8)) return null;
    const midi = 12 * (parseInt(m[3]) + 1) + SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    out.push({ f: 440 * Math.pow(2, (midi - 69) / 12), d: beats * beat });
  }
  return out;
}

export const validTune = (n: string) => parseTune(n) !== null;

export async function renderTune(notation: string, reversed: boolean): Promise<AudioBuffer> {
  const seq = parseTune(notation) ?? [];
  const total = seq.reduce((s, x) => s + x.d, 0) + 0.4;
  const off = new OfflineAudioContext(1, Math.ceil(44100 * total), 44100);
  let t = 0.05;
  seq.forEach(({ f, d }) => {
    const o = off.createOscillator(); const g = off.createGain();
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.95);
    o.connect(g).connect(off.destination); o.start(t); o.stop(t + d);
    t += d;
  });
  const buf = await off.startRendering();
  if (reversed) buf.getChannelData(0).reverse();
  return buf;
}

export async function playTune(notation: string, reversed: boolean): Promise<AudioBufferSourceNode | null> {
  const a = getAudio(); if (!a) return null;
  const b = await renderTune(notation, reversed);
  const s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start();
  return s;
}
