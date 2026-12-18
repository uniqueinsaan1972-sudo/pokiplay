"use client";
/* Thin wrappers over the browser Web Speech APIs. Everything is optional: callers must offer a manual fallback. */

/* eslint-disable @typescript-eslint/no-explicit-any */
export const speechRecognitionSupported = () => typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
export const speechSynthesisSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function listen(o: { lang?: string; maxMs?: number; onInterim?: (t: string) => void; onEnd: (finalText: string) => void; onError: (e: string) => void }) {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) { o.onError("unsupported"); return null; }
  const r = new SR();
  r.lang = o.lang ?? "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let text = ""; let ended = false;
  const done = () => { if (ended) return; ended = true; clearTimeout(timer); o.onEnd(text.trim()); };
  r.onresult = (e: any) => { text = Array.from(e.results).map((x: any) => x[0].transcript).join(" "); o.onInterim?.(text); };
  r.onerror = (e: any) => { if (!ended) { ended = true; clearTimeout(timer); o.onError(e.error || "error"); } };
  r.onend = done;
  const timer = setTimeout(() => { try { r.stop(); } catch { /* noop */ } }, o.maxMs ?? 9000);
  try { r.start(); } catch { o.onError("start-failed"); return null; }
  return { stop: () => { try { r.stop(); } catch { /* noop */ } } };
}

export function speak(text: string, o: { pitch?: number; rate?: number; voice?: number } = {}) {
  if (!speechSynthesisSupported()) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.pitch = o.pitch ?? 1; u.rate = o.rate ?? 1; u.volume = 1;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  if (voices.length) u.voice = voices[(o.voice ?? 0) % voices.length];
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  return true;
}
