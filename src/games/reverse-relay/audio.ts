import { getAudio } from "@/lib/sound";

/**
 * Local-only audio helpers for Reverse Relay. Recordings live in memory (AudioBuffers) for the length of one turn.
 * Nothing is uploaded, stored or sent anywhere.
 */
export type Clip = { buffer: AudioBuffer; reversed: AudioBuffer; peaks: number[] };
export type Recorder = { stop: () => void; cancel: () => void; done: Promise<Blob | null> };

export const canRecord = () =>
  typeof window !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof MediaRecorder !== "undefined" &&
  !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

function pickMime(): string | undefined {
  const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus", "audio/aac"]; // Safari → mp4, Chrome/Firefox → webm/ogg
  return candidates.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } });
}

export async function startRecording(onLevel: (n: number) => void, maxMs: number): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

  const a = getAudio();
  let src: MediaStreamAudioSourceNode | null = null, an: AnalyserNode | null = null;
  let iv = 0, tm = 0, cancelled = false, cleaned = false;
  if (a) {
    try {
      src = a.createMediaStreamSource(stream); an = a.createAnalyser(); an.fftSize = 1024; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      iv = window.setInterval(() => { an!.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; onLevel(Math.sqrt(s / buf.length)); }, 60);
    } catch { /* level meter is optional */ }
  }
  const cleanup = () => {
    if (cleaned) return; cleaned = true;
    window.clearInterval(iv); window.clearTimeout(tm);
    try { src?.disconnect(); an?.disconnect(); } catch { /* noop */ }
    stream.getTracks().forEach((t) => t.stop()); // release the microphone
  };
  const done = new Promise<Blob | null>((resolve) => {
    rec.onstop = () => { cleanup(); resolve(cancelled || !chunks.length ? null : new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" })); };
    rec.onerror = () => { cleanup(); resolve(null); };
  });
  tm = window.setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, maxMs);
  rec.start();
  return {
    stop: () => { if (rec.state !== "inactive") rec.stop(); },
    cancel: () => { cancelled = true; if (rec.state !== "inactive") rec.stop(); else cleanup(); },
    done,
  };
}

const decode = (a: AudioContext, data: ArrayBuffer) => new Promise<AudioBuffer>((res, rej) => { a.decodeAudioData(data, res, rej); });

/** Cut leading/trailing silence so the reversed clip starts speaking immediately. */
function trim(a: AudioContext, b: AudioBuffer): AudioBuffer {
  const ch = b.getChannelData(0), win = Math.max(1, Math.floor(b.sampleRate * 0.01));
  const rms: number[] = [];
  for (let i = 0; i < ch.length; i += win) { let s = 0; const e = Math.min(ch.length, i + win); for (let j = i; j < e; j++) s += ch[j] * ch[j]; rms.push(Math.sqrt(s / (e - i))); }
  let peak = 0; for (const r of rms) if (r > peak) peak = r;
  if (peak < 0.004) return b; // silence
  const thr = Math.max(0.01, peak * 0.08);
  const first = rms.findIndex((r) => r > thr);
  if (first < 0) return b;
  let last = rms.length - 1; while (last > first && rms[last] <= thr) last--;
  const pad = 6; // 60 ms
  const s = Math.max(0, (first - pad) * win), e = Math.min(ch.length, (last + 1 + pad) * win);
  if (e - s < b.sampleRate * 0.3) return b;
  const out = a.createBuffer(b.numberOfChannels, e - s, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) out.copyToChannel(b.getChannelData(c).subarray(s, e), c);
  return out;
}

/** Make quiet phone recordings clearly audible (peak → 0.9, max ×8). */
function normalise(b: AudioBuffer) {
  let peak = 0;
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
  if (peak < 0.001) return;
  const k = Math.min(8, 0.9 / peak);
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
}

function reverse(a: AudioContext, b: AudioBuffer): AudioBuffer {
  const out = a.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const src = b.getChannelData(c), dst = new Float32Array(src.length);
    for (let i = 0, n = src.length; i < n; i++) dst[i] = src[n - 1 - i];
    out.copyToChannel(dst, c);
  }
  return out;
}

function peaksOf(b: AudioBuffer, bins = 36): number[] {
  const d = b.getChannelData(0), size = Math.max(1, Math.floor(d.length / bins)), out: number[] = [];
  for (let i = 0; i < bins; i++) { let m = 0; for (let j = i * size; j < Math.min(d.length, (i + 1) * size); j++) { const v = Math.abs(d[j]); if (v > m) m = v; } out.push(m); }
  const top = Math.max(0.001, ...out);
  return out.map((v) => v / top);
}

export async function makeClip(blob: Blob): Promise<Clip> {
  const a = getAudio();
  if (!a) throw new Error("Web Audio not available");
  const raw = await decode(a, await blob.arrayBuffer());
  const buffer = trim(a, raw);
  normalise(buffer);
  return { buffer, reversed: reverse(a, buffer), peaks: peaksOf(buffer) };
}

export function playBuffer(b: AudioBuffer, onEnd?: () => void): { stop: () => void } | null {
  const a = getAudio();
  if (!a) return null;
  if (a.state !== "running") a.resume().catch(() => {});
  const s = a.createBufferSource(); s.buffer = b;
  const g = a.createGain(); g.gain.value = 1;
  s.connect(g).connect(a.destination);
  let ended = false;
  s.onended = () => { if (ended) return; ended = true; try { s.disconnect(); g.disconnect(); } catch { /* noop */ } onEnd?.(); };
  s.start();
  return { stop: () => { try { s.stop(); } catch { /* already stopped */ } } };
}
