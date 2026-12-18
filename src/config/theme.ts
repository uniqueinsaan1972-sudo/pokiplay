import type { AccentKey } from "@/types";

export const ACCENTS: Record<AccentKey, { solid: string; tint: string; deep: string; ink: string }> = {
  lime: { solid: "#B9F500", tint: "#F0FFB8", deep: "#8CBF00", ink: "#17191D" },
  blue: { solid: "#4388FF", tint: "#E4EEFF", deep: "#2A6BE0", ink: "#FFFFFF" },
  coral: { solid: "#FF6B72", tint: "#FFE6E8", deep: "#E6484F", ink: "#FFFFFF" },
  orange: { solid: "#FF9C43", tint: "#FFEEDB", deep: "#E57E1F", ink: "#17191D" },
  violet: { solid: "#9875FF", tint: "#EEE8FF", deep: "#7550E6", ink: "#FFFFFF" },
  aqua: { solid: "#45D9CE", tint: "#DAF8F5", deep: "#1FB8AD", ink: "#17191D" },
};

export const AVATAR_EMOJIS = ["😎", "🦊", "🐼", "🐸", "🦄", "🐙", "🐯", "🐵", "🦁", "🐧", "👾", "🤖", "🎧", "🧢", "🌈", "🍕"];
export const AVATAR_COLORS: AccentKey[] = ["lime", "blue", "coral", "orange", "violet", "aqua"];
