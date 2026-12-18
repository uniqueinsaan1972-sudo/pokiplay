"use client";
// Tiny WebAudio sfx + haptics. Everything is synthesised — no audio files.
let enabled = true;
let hapticsOn = true;
let volume = 0.7;
let ctx: AudioContext | null = null;

export const configureSound = (o: { sound: boolean; haptics: boolean; volume: number }) => {
  enabled = o.sound; hapticsOn = o.haptics; volume = o.volume;
};

export function getAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function tone(freq: number, dur = 0.12, type: OscillatorType = "sine", gain = 0.18, delay = 0, force = false) {
  if (!enabled && !force) return;
  const a = getAudio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  const t = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain * volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const buzz = (ms: number | number[] = 12) => {
  const ua = typeof navigator !== "undefined" ? (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation : undefined;
  if (hapticsOn && typeof navigator !== "undefined" && "vibrate" in navigator && (!ua || ua.hasBeenActive)) navigator.vibrate(ms);
};

export const sfx = {
  tap: () => { tone(620, 0.05, "triangle", 0.1); buzz(8); },
  pop: () => { tone(740, 0.08, "sine", 0.15); tone(1040, 0.08, "sine", 0.1, 0.05); buzz(10); },
  good: () => { tone(660, 0.1, "triangle"); tone(880, 0.14, "triangle", 0.18, 0.08); buzz(15); },
  bad: () => { tone(220, 0.18, "sawtooth", 0.12); tone(160, 0.2, "sawtooth", 0.1, 0.1); buzz([20, 30, 20]); },
  tick: () => tone(900, 0.04, "square", 0.05),
  go: () => { tone(523, 0.1, "triangle"); tone(784, 0.2, "triangle", 0.2, 0.1); buzz(30); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.2, i * 0.11)); buzz([30, 40, 60]); },
};
