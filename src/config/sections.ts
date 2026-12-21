import { GAMES } from "@/config/games";

/** Sections shown on the Games page (and Home). Admin → Game sections controls name, order, visibility and games. */
export type GameSection = { id: string; title: string; emoji: string; visible: boolean; gameIds: string[] };

const ids = (list: string[]) => list.filter((id) => GAMES.some((g) => g.id === id));
export const SECTIONS_DEFAULT: GameSection[] = [
  { id: "popular", title: "Popular", emoji: "🔥", visible: true, gameIds: ids(GAMES.filter((g) => g.tag === "popular").map((g) => g.id)).length ? GAMES.filter((g) => g.tag === "popular").map((g) => g.id) : ids(["finger-picker", "reaction-race", "act-guess", "ai-voice-copy"]) },
  { id: "top", title: "Top picks", emoji: "🏆", visible: true, gameIds: ids(["reaction-race", "finger-picker", "act-guess", "ai-voice-copy", "reverse-relay", "tongue-twister"]) },
  { id: "cousins", title: "Best with cousins", emoji: "👨‍👩‍👧‍👦", visible: true, gameIds: ids(["finger-picker", "act-guess", "count-action", "reverse-relay", "category-rush", "reaction-race"]) },
  { id: "fresh", title: "New & fresh", emoji: "✨", visible: true, gameIds: GAMES.filter((g) => g.tag === "new" || g.tag === "added").map((g) => g.id) },
];
