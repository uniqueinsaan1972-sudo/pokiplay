import type { Stats } from "@/types";

export type Achievement = { id: string; title: string; desc: string; emoji: string; test: (s: Stats, ctx: { players: number; bestScore: number }) => boolean };

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-game", title: "First Steps", desc: "Finish your first game", emoji: "🎮", test: (s) => s.played >= 1 },
  { id: "first-win", title: "Winner Winner", desc: "Win a game", emoji: "🏆", test: (s) => s.wins >= 1 },
  { id: "on-fire", title: "On Fire", desc: "Win 5 games", emoji: "🔥", test: (s) => s.wins >= 5 },
  { id: "explorer", title: "Explorer", desc: "Play 5 different games", emoji: "🧭", test: (s) => Object.keys(s.perGame).length >= 5 },
  { id: "party", title: "Party Starter", desc: "Play with 4+ players", emoji: "🎉", test: (_s, c) => c.players >= 4 },
  { id: "century", title: "Century Club", desc: "Earn 100 total points", emoji: "💯", test: (s) => s.points >= 100 },
  { id: "high-roller", title: "High Roller", desc: "Score 50+ in one game", emoji: "⭐", test: (_s, c) => c.bestScore >= 50 },
  { id: "marathon", title: "Marathon", desc: "Play 20 games", emoji: "🏅", test: (s) => s.played >= 20 },
];
