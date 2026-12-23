import type { Stats } from "@/types";

/** Avatar frames. Games-based frames unlock automatically by games played; special ones by wins or leaderboard rank. */
export type Frame = {
  id: string; name: string; kind: "games" | "wins" | "rank"; need: number; blurb: string;
  c: [string, string, string]; glow: string; anim?: boolean; fx?: "crown" | "sparkle" | "fire";
};

export const FRAMES: Frame[] = [
  { id: "copper", name: "Copper", kind: "games", need: 5, blurb: "Play 5 games", c: ["#B87333", "#E8A56B", "#8A4B1F"], glow: "rgba(184,115,51,.35)" },
  { id: "bronze", name: "Bronze", kind: "games", need: 10, blurb: "Play 10 games", c: ["#CD7F32", "#F4BE88", "#8B5A2B"], glow: "rgba(205,127,50,.4)" },
  { id: "silver", name: "Silver", kind: "games", need: 25, blurb: "Play 25 games", c: ["#B9C2CE", "#F7F9FB", "#8590A1"], glow: "rgba(150,163,180,.45)" },
  { id: "gold", name: "Gold", kind: "games", need: 50, blurb: "Play 50 games", c: ["#F2B705", "#FFE680", "#B8860B"], glow: "rgba(245,183,5,.5)" },
  { id: "platinum", name: "Platinum", kind: "games", need: 100, blurb: "Play 100 games", c: ["#5FDCD6", "#EBFFFE", "#2FA9A3"], glow: "rgba(70,210,205,.5)", fx: "sparkle" },
  { id: "diamond", name: "Diamond", kind: "games", need: 250, blurb: "Play 250 games", c: ["#4C9BFF", "#E3F2FF", "#7CC4FF"], glow: "rgba(76,155,255,.6)", anim: true, fx: "sparkle" },
  { id: "master", name: "Master", kind: "games", need: 500, blurb: "Play 500 games", c: ["#8E63FF", "#E6DCFF", "#5B3BD1"], glow: "rgba(142,99,255,.6)", anim: true, fx: "sparkle" },
  { id: "beast", name: "Beast", kind: "games", need: 999, blurb: "Play 999 games", c: ["#FF3B30", "#FFD23F", "#B3001B"], glow: "rgba(255,80,40,.7)", anim: true, fx: "fire" },
  { id: "champion", name: "Champion", kind: "wins", need: 50, blurb: "Win 50 games", c: ["#F2B705", "#FFF3B0", "#E08A00"], glow: "rgba(245,183,5,.6)", anim: true, fx: "crown" },
  { id: "top10", name: "Top 10", kind: "rank", need: 10, blurb: "Reach the Top 10 (after 20+ games)", c: ["#17D4C0", "#17191D", "#7DF2E6"], glow: "rgba(23,212,192,.6)", anim: true, fx: "crown" },
];

export const frameById = (id?: string | null) => (id ? FRAMES.find((f) => f.id === id) : undefined);

export type FrameState = { unlocked: boolean; value: number; need: number; label: string };
export function frameState(f: Frame, s: Pick<Stats, "played" | "wins">, rank?: number, gifted?: string[]): FrameState {
  if (gifted?.includes(f.id)) return { unlocked: true, value: 1, need: 1, label: "Gift from POKIPLAY 🎁" };
  if (f.kind === "rank") { const ok = rank !== undefined && rank <= f.need && s.played >= 20; return { unlocked: ok, value: ok ? 1 : 0, need: 1, label: ok ? "Unlocked" : "Reach the Top 10 after 20+ games" }; }
  const value = f.kind === "games" ? s.played : s.wins;
  return { unlocked: value >= f.need, value: Math.min(value, f.need), need: f.need, label: `${Math.min(value, f.need)} / ${f.need} ${f.kind === "games" ? "games" : "wins"}` };
}

/** Best games-based frame for a player with this many games (used for leaderboard rivals). */
export const bestFrameForGames = (played: number) => [...FRAMES].filter((f) => f.kind === "games" && played >= f.need).sort((a, b) => b.need - a.need)[0];
