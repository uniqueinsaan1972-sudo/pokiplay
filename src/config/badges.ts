import type { Stats } from "@/types";

/** Badges are defined in the Admin panel (Admin → Badges). These are the defaults + helpers. */
export type Tier = "rookie" | "rising" | "prime" | "elite" | "legend" | "mythic";
export const TIERS: Record<Tier, { label: string; a: string; b: string }> = {
  rookie: { label: "Rookie", a: "#CDD4DC", b: "#8C97A6" },
  rising: { label: "Rising", a: "#86B7FF", b: "#3F7BEA" },
  prime: { label: "Prime", a: "#62EDDD", b: "#0FB5A3" },
  elite: { label: "Elite", a: "#FFC584", b: "#F5841F" },
  legend: { label: "Legend", a: "#FF959B", b: "#E8454F" },
  mythic: { label: "Mythic", a: "#FFE96E", b: "#E9B800" },
};
export const TIER_IDS = Object.keys(TIERS) as Tier[];

export type Metric = "played" | "wins" | "points" | "variety" | "gamePlays" | "gameWins" | "winRate";
export const METRICS: { id: Metric; label: string; unit: string; needsGame: boolean }[] = [
  { id: "played", label: "Games played", unit: "games", needsGame: false },
  { id: "wins", label: "Games won", unit: "wins", needsGame: false },
  { id: "points", label: "Total points", unit: "points", needsGame: false },
  { id: "variety", label: "Different games tried", unit: "games", needsGame: false },
  { id: "gamePlays", label: "Plays of one game", unit: "plays", needsGame: true },
  { id: "gameWins", label: "Wins in one game", unit: "wins", needsGame: true },
  { id: "winRate", label: "Win rate % (after 10 games)", unit: "%", needsGame: false },
];

export type BadgeDef = {
  id: string; name: string; symbol: string; tier: Tier; level: number;
  mission: string; metric: Metric; gameId?: string; target: number;
  reward: string; bonus: number; enabled: boolean;
};

export function badgeProgress(b: Pick<BadgeDef, "metric" | "gameId">, s: Stats): number {
  switch (b.metric) {
    case "played": return s.played;
    case "wins": return s.wins;
    case "points": return s.points;
    case "variety": return Object.keys(s.perGame).length;
    case "gamePlays": return (b.gameId && s.perGame[b.gameId]?.played) || 0;
    case "gameWins": return (b.gameId && s.perGame[b.gameId]?.wins) || 0;
    case "winRate": return s.played >= 10 ? Math.round((s.wins / s.played) * 100) : 0;
  }
}

export const romanOrNumber = (n: number) => String(n);

const d = (id: string, name: string, symbol: string, tier: Tier, level: number, mission: string, metric: Metric, target: number, reward: string, bonus = 0, gameId?: string): BadgeDef =>
  ({ id, name, symbol, tier, level, mission, metric, target, reward, bonus, gameId, enabled: true });

export const BADGES_DEFAULT: BadgeDef[] = [
  d("first-steps", "First Steps", "🎮", "rookie", 1, "Finish your first game", "played", 1, "+10 points", 10),
  d("first-win", "Winner Winner", "🏆", "rookie", 2, "Win a game", "wins", 1, "+15 points", 15),
  d("warming-up", "Warming Up", "🔥", "rookie", 3, "Play 10 games", "played", 10, "Unlocks the Bronze frame", 25),
  d("explorer", "Explorer", "🧭", "prime", 1, "Try 5 different games", "variety", 5, "+30 points", 30),
  d("century", "Century Club", "💯", "prime", 2, "Earn 100 points", "points", 100, "+30 points", 30),
  d("voice-star", "Voice Star", "🎤", "prime", 3, "Play Reverse Relay 3 times", "gamePlays", 3, "+40 points", 40, "reverse-relay"),
  d("all-rounder", "All-Rounder", "🌍", "prime", 4, "Try 12 different games", "variety", 12, "+80 points", 80),
  d("regular", "Regular", "🎯", "rising", 1, "Play 25 games", "played", 25, "Unlocks the Silver frame", 50),
  d("on-fire", "On Fire", "⚡", "rising", 2, "Win 5 games", "wins", 5, "+50 points", 50),
  d("dedicated", "Dedicated", "🚀", "rising", 3, "Play 50 games", "played", 50, "Unlocks the Gold frame", 100),
  d("reflex-king", "Reflex King", "🕹️", "elite", 1, "Win Reaction Race 3 times", "gameWins", 3, "+75 points", 75, "reaction-race"),
  d("champion", "Champion", "👑", "elite", 2, "Win 25 games", "wins", 25, "+150 points", 150),
  d("thousand", "Thousand Club", "💎", "elite", 3, "Earn 1,000 points", "points", 1000, "+200 points", 200),
  d("sharp", "Sharp Shooter", "🎖️", "elite", 4, "Keep a 60% win rate", "winRate", 60, "+150 points", 150),
  d("legend", "Living Legend", "🦁", "legend", 7, "Play 250 games", "played", 250, "Diamond frame + Legend status", 500),
];
