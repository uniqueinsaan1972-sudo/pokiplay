"use client";
import { useSyncExternalStore } from "react";
import * as D from "@/config/content-defaults";
import { GAMES } from "@/config/games";
import { validTune } from "@/lib/tunes";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";
import { BADGES_DEFAULT, METRICS, TIER_IDS, type BadgeDef } from "@/config/badges";
import { SECTIONS_DEFAULT, type GameSection } from "@/config/sections";
import type { GameMeta } from "@/types";

/**
 * Game content store. Defaults live in config/content-defaults.ts; the admin panel writes OVERRIDES
 * (localStorage in Demo Mode, `game_content` table when Supabase is configured). Games read through
 * useContent(); invalid / too-small overrides are ignored so a bad edit can never break a game.
 */
export type Content = {
  dares: string[]; phrases: string[]; tunes: Record<string, string>; twisters: string[]; starters: string[];
  relay: string[]; art: Record<string, string>; badges: BadgeDef[]; sections: GameSection[]; faces: string[]; filters: { id: string; css: string }[]; stickers: string[];
  puzzles: [string, string][]; words: [string, string][]; riddles: D.Riddle[]; lines: string[];
  cats: [string, string][]; letters: string; emotionsOff: string[]; soundsOff: string[];
  rules: typeof D.RULES_DEFAULT; disabledGames: string[]; featuredGame: string;
};
export type ContentKey = keyof Content;

export const DEFAULT_CONTENT: Content = {
  dares: D.DARES_DEFAULT, relay: D.RELAY_DEFAULT, art: {}, badges: BADGES_DEFAULT, sections: SECTIONS_DEFAULT, phrases: D.PHRASES_DEFAULT, tunes: D.TUNES_DEFAULT, twisters: D.TWISTERS_DEFAULT, starters: D.STARTERS_DEFAULT,
  faces: D.FACES_DEFAULT, filters: D.FILTERS_DEFAULT, stickers: D.STICKERS_DEFAULT, puzzles: D.PUZZLES_DEFAULT, words: D.WORDS_DEFAULT,
  riddles: D.MYSTERIES_DEFAULT, lines: D.LINES_DEFAULT, cats: D.CATS_DEFAULT, letters: D.LETTERS_DEFAULT, emotionsOff: [], soundsOff: [],
  rules: D.RULES_DEFAULT, disabledGames: [], featuredGame: "",
};

/** Minimum number of items each list needs so the games keep working. */
export const MIN: Partial<Record<ContentKey, number>> = {
  dares: 3, relay: 3, phrases: 3, tunes: 4, twisters: 3, starters: 3, faces: 3, filters: 1, stickers: 3, puzzles: 5, words: 3, riddles: 2, lines: 3, cats: 3,
};
export const RULE_LIMITS: Record<keyof typeof D.RULES_DEFAULT, [number, number]> = {
  clapEvery: [2, 9], jumpEvery: [2, 9], countSeconds: [10, 90], battleSeconds: [10, 90], chainSeconds: [5, 60],
  decoderSeconds: [15, 120], mysterySeconds: [15, 120], rushSeconds: [10, 90], actSeconds: [15, 180],
};

const str = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0;
const strs = (x: unknown): x is string[] => Array.isArray(x) && x.every(str);

const validBadge = (b: unknown): boolean => {
  const x = b as BadgeDef;
  return !!x && typeof x === "object" && /^[a-z0-9-]{2,30}$/.test(x.id) && typeof x.name === "string" && x.name.trim().length >= 2 && x.name.length <= 24
    && typeof x.symbol === "string" && x.symbol.length >= 1 && x.symbol.length <= 8 && TIER_IDS.includes(x.tier)
    && Number.isInteger(x.level) && x.level >= 1 && x.level <= 9 && typeof x.mission === "string" && x.mission.trim().length >= 4 && x.mission.length <= 120
    && METRICS.some((m) => m.id === x.metric && (!m.needsGame || GAMES.some((g) => g.id === x.gameId)))
    && Number.isFinite(x.target) && x.target >= 1 && x.target <= 1_000_000 && typeof x.reward === "string" && x.reward.length <= 60
    && Number.isFinite(x.bonus) && x.bonus >= 0 && x.bonus <= 10_000 && typeof x.enabled === "boolean";
};
const validSection = (s: unknown): boolean => {
  const x = s as GameSection;
  return !!x && typeof x === "object" && /^[a-z0-9-]{2,30}$/.test(x.id) && typeof x.title === "string" && x.title.trim().length >= 1 && x.title.length <= 28
    && typeof x.emoji === "string" && x.emoji.length <= 12 && typeof x.visible === "boolean"
    && Array.isArray(x.gameIds) && x.gameIds.length <= 40 && x.gameIds.every((id) => GAMES.some((g) => g.id === id));
};

/** Game image sources we accept: a compressed data URL (Demo Mode), an https URL (Supabase Storage / CDN) or a /public path. */
export const validArtUrl = (u: unknown): u is string =>
  typeof u === "string" && (
    (/^data:image\/(webp|jpeg|png);base64,/.test(u) && u.length <= 700_000) ||
    (/^https:\/\//.test(u) && u.length <= 600) ||
    (/^\/[\w\-./]+\.(webp|jpe?g|png)$/.test(u) && u.length <= 200)
  );

export function validate(key: ContentKey, v: unknown): boolean {
  const min = MIN[key] ?? 0;
  switch (key) {
    case "dares": case "relay": case "phrases": case "twisters": case "starters": case "faces": case "stickers": case "lines":
      return strs(v) && v.length >= min;
    case "puzzles": case "words": case "cats":
      return Array.isArray(v) && v.length >= min && v.every((p) => Array.isArray(p) && p.length === 2 && str(p[0]) && str(p[1]));
    case "filters": return Array.isArray(v) && v.length >= min && v.every((f) => f && str(f.id) && str(f.css));
    case "tunes": return !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length >= min && Object.entries(v as Record<string, unknown>).every(([k, n]) => str(k) && str(n) && validTune(n as string));
    case "riddles": return Array.isArray(v) && v.length >= min && v.every((r) => r && strs(r.a) && r.a.length > 0 && Array.isArray(r.hints) && r.hints.length === 3 && r.hints.every(str) && str(r.emoji));
    case "badges": return Array.isArray(v) && v.length <= 60 && new Set((v as BadgeDef[]).map((b) => b?.id)).size === v.length && (v as BadgeDef[]).every(validBadge);
    case "sections": return Array.isArray(v) && v.length <= 20 && new Set((v as GameSection[]).map((s) => s?.id)).size === v.length && (v as GameSection[]).every(validSection);
    case "art": return !!v && typeof v === "object" && !Array.isArray(v) && Object.entries(v as Record<string, unknown>).every(([id, u]) => GAMES.some((g) => g.id === id) && validArtUrl(u));
    case "letters": return typeof v === "string" && /^[A-Za-z]{5,26}$/.test(v);
    case "emotionsOff": return Array.isArray(v) && v.length < D.EMOTION_IDS.length && v.every((x) => typeof x === "string");
    case "soundsOff": return Array.isArray(v) && v.length <= D.SOUND_IDS.length - 4 && v.every((x) => typeof x === "string");
    case "disabledGames": return Array.isArray(v) && v.length < GAMES.length && v.every((x) => typeof x === "string");
    case "featuredGame": return typeof v === "string";
    case "rules": return !!v && typeof v === "object" && (Object.keys(RULE_LIMITS) as (keyof typeof RULE_LIMITS)[]).every((k) => { const n = (v as Record<string, number>)[k]; return Number.isFinite(n) && n >= RULE_LIMITS[k][0] && n <= RULE_LIMITS[k][1]; });
  }
}

const KEY = "pokiplay.content.v1";
let cache: Content | null = null;
const listeners = new Set<() => void>();

export const readOverrides = (): Partial<Content> => {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
};

function build(): Content {
  const o = readOverrides();
  const out = { ...DEFAULT_CONTENT } as Record<string, unknown>;
  (Object.keys(DEFAULT_CONTENT) as ContentKey[]).forEach((k) => { if (o[k] !== undefined && validate(k, o[k])) out[k] = o[k]; });
  return out as Content;
}
const notify = () => { cache = null; listeners.forEach((l) => l()); };
export const getContent = (): Content => (typeof window === "undefined" ? DEFAULT_CONTENT : (cache ??= build()));

function subscribe(l: () => void) {
  listeners.add(l);
  const on = (e: StorageEvent) => { if (e.key === KEY) notify(); };
  window.addEventListener("storage", on);
  return () => { listeners.delete(l); window.removeEventListener("storage", on); };
}
export const useContent = (): Content => useSyncExternalStore(subscribe, getContent, () => DEFAULT_CONTENT);

/** Admin write API. Returns false when the value is invalid (nothing is saved). */
export function setOverride<K extends ContentKey>(key: K, value: Content[K]): boolean {
  if (!validate(key, value)) return false;
  const o = readOverrides(); (o as Record<string, unknown>)[key] = value;
  localStorage.setItem(KEY, JSON.stringify(o)); notify(); void pushRemote(key, value);
  return true;
}
export function resetOverride(key: ContentKey) {
  const o = readOverrides(); delete o[key]; localStorage.setItem(KEY, JSON.stringify(o)); notify(); void pushRemote(key, null);
}
export function resetAllOverrides() { localStorage.removeItem(KEY); notify(); }
export const isOverridden = (key: ContentKey) => readOverrides()[key] !== undefined;
export function importOverrides(json: string): { ok: boolean; applied: string[]; skipped: string[] } {
  let data: Record<string, unknown>;
  try { data = JSON.parse(json); } catch { return { ok: false, applied: [], skipped: [] }; }
  const applied: string[] = [], skipped: string[] = [], o = readOverrides() as Record<string, unknown>;
  Object.entries(data).forEach(([k, v]) => { if (k in DEFAULT_CONTENT && validate(k as ContentKey, v)) { o[k] = v; applied.push(k); } else skipped.push(k); });
  localStorage.setItem(KEY, JSON.stringify(o)); notify();
  return { ok: true, applied, skipped };
}

// ---- Supabase sync (table: game_content(key text primary key, value jsonb)). Admin writes, everyone reads.
async function pushRemote(key: string, value: unknown) {
  if (!supabase) return;
  const res = value === null ? await supabase.from("game_content").delete().eq("key", key) : await supabase.from("game_content").upsert({ key, value });
  if (res.error) { console.warn("game_content sync failed", res.error.message); toast("Saved on this device only: sign in as admin and run supabase/migration-2.sql so every device sees it", "⚠️"); }
}
let pulling = false;
/** Download the admin's content (thumbnails, texts…) so phones and other computers see it. Safe to call often. */
export async function pullRemoteContent() {
  if (!supabase || pulling || typeof window === "undefined") return;
  pulling = true;
  try {
    const { data, error } = await supabase.from("game_content").select("key,value");
    if (error || !data) return;
    const local = readOverrides() as Record<string, unknown>;
    if (data.length === 0) { // nothing on the server yet: upload what this (admin) device has, never wipe it
      Object.entries(local).forEach(([k, v]) => void pushRemote(k, v));
      return;
    }
    const o: Record<string, unknown> = {};
    data.forEach((r: { key: string; value: unknown }) => { if (r.key in DEFAULT_CONTENT && validate(r.key as ContentKey, r.value)) o[r.key] = r.value; });
    if (JSON.stringify(o) !== JSON.stringify(local)) { localStorage.setItem(KEY, JSON.stringify(o)); notify(); }
  } finally { pulling = false; }
}

export const useEnabledGames = (): GameMeta[] => { const c = useContent(); return GAMES.filter((g) => !c.disabledGames.includes(g.id)); };
