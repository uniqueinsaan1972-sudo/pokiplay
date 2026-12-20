import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

type GameProps = { ctx: GameCtx; game: GameMeta };
const load = (fn: () => Promise<{ default: ComponentType<GameProps> }>) => dynamic(fn, { ssr: false });

// One independent module per activity, code-split so the app stays light on low-end phones.
export const GAME_COMPONENTS: Record<string, ComponentType<GameProps>> = {
  "finger-picker": load(() => import("@/games/finger-picker")),
  "ai-voice-copy": load(() => import("@/games/ai-voice-copy")),
  "reverse-audio": load(() => import("@/games/reverse-audio")),
  "count-action": load(() => import("@/games/count-action")),
  "word-chain": load(() => import("@/games/word-chain")),
  "camera-filter": load(() => import("@/games/camera-filter")),
  "number-battle": load(() => import("@/games/number-battle")),
  "emoji-decoder": load(() => import("@/games/emoji-decoder")),
  "memory-master": load(() => import("@/games/memory-master")),
  "sound-detective": load(() => import("@/games/sound-detective")),
  "tongue-twister": load(() => import("@/games/tongue-twister")),
  "act-guess": load(() => import("@/games/act-guess")),
  "reaction-race": load(() => import("@/games/reaction-race")),
  mystery: load(() => import("@/games/mystery")),
  "emotion-voice": load(() => import("@/games/emotion-voice")),
  "category-rush": load(() => import("@/games/category-rush")),
  "reverse-relay": load(() => import("@/games/reverse-relay")),
};
