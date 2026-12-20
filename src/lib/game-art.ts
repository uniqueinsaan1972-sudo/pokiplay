"use client";
import { getContent, resetOverride, setOverride } from "@/lib/content";
import { supabase } from "@/lib/supabase";

/**
 * Admin-uploaded game images. The image is resized + compressed in the browser first.
 *  - Demo Mode: stored as a small data URL in this browser (only the admin's browser sees it).
 *  - Supabase configured: uploaded to the public Storage bucket "game-art"; only the URL is saved,
 *    so every player sees it. (Bucket + policies: supabase/schema.sql.)
 */
const BUCKET = "game-art";
const ACCEPT = ["image/png", "image/jpeg", "image/webp"];
export const ART_MAX_INPUT = 10 * 1024 * 1024;
type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

async function toBitmap(file: File): Promise<{ src: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try { const b = await createImageBitmap(file); return { src: b, width: b.width, height: b.height, close: () => b.close() }; } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("That image couldn't be read.")); img.src = url; });
  return { src: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

const toBlob = (cv: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((res) => cv.toBlob(res, type, q));

/** Resize (max 1280px wide) and compress to WebP (JPEG fallback), trying smaller settings until it's lean. */
async function encode(file: File): Promise<Blob> {
  const bmp = await toBitmap(file);
  try {
    let last: Blob | null = null;
    for (const [maxW, q] of [[1280, 0.82], [1280, 0.7], [1100, 0.62], [900, 0.55]] as const) {
      const scale = Math.min(1, maxW / bmp.width), w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const g = cv.getContext("2d"); if (!g) throw new Error("Image tools aren't available in this browser.");
      g.drawImage(bmp.src, 0, 0, w, h);
      let b = await toBlob(cv, "image/webp", q);
      if (!b || b.type !== "image/webp") b = await toBlob(cv, "image/jpeg", q); // older Safari has no WebP encoder
      if (!b) continue;
      last = b;
      if (b.size <= 330_000) return b; // keeps Demo Mode storage and page loads light
    }
    if (last) return last;
    throw new Error("That image couldn't be processed.");
  } finally { bmp.close(); }
}

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("That image couldn't be read.")); r.readAsDataURL(b); });

async function uploadRemote(id: string, b: Blob): Promise<string> {
  if (!supabase) throw new Error("Supabase isn't configured");
  const path = `${id}-${Date.now()}.${b.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, b, { contentType: b.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}. Did you create the "${BUCKET}" bucket (see supabase/schema.sql) and sign in as admin?`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
async function removeRemote(url: string) {
  if (!supabase) return;
  const i = url.indexOf(`/${BUCKET}/`); if (i < 0) return;
  try { await supabase.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + BUCKET.length + 2).split("?")[0])]); } catch { /* best effort */ }
}

export async function saveGameArt(id: string, file: File): Promise<Result> {
  if (!ACCEPT.includes(file.type)) return fail("Please choose a PNG, JPG or WebP image.");
  if (file.size > ART_MAX_INPUT) return fail("That file is over 10 MB — choose a smaller one.");
  try {
    const blob = await encode(file);
    const url = supabase ? await uploadRemote(id, blob) : await toDataUrl(blob);
    const cur = getContent().art;
    let saved = false;
    try { saved = setOverride("art", { ...cur, [id]: url }); }
    catch { return fail("This browser's storage is full. Remove another image, or connect Supabase to host images online."); }
    if (!saved) return fail("That image is too large to save. Try a simpler or smaller picture.");
    if (supabase && cur[id]) void removeRemote(cur[id]);
    return { ok: true };
  } catch (e) { return fail(e instanceof Error ? e.message : "Upload failed."); }
}

export async function removeGameArt(id: string): Promise<Result> {
  const cur = getContent().art;
  if (!cur[id]) return { ok: true };
  const next = { ...cur }; delete next[id];
  try { if (Object.keys(next).length === 0) resetOverride("art"); else setOverride("art", next); }
  catch { return fail("Couldn't update this browser's storage."); }
  if (supabase) void removeRemote(cur[id]);
  return { ok: true };
}
