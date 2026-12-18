import type { Room, RoomPlayer, User } from "@/types";
import { getTabId } from "@/lib/tab";
import { AVATAR_COLORS, AVATAR_EMOJIS } from "@/config/theme";
import { uid } from "@/lib/utils";

export const meAsRoomPlayer = (user: User, taken: string[] = []): RoomPlayer => {
  let name = user.username, n = 2;
  while (taken.includes(name)) name = `${user.username} (${n++})`;
  return { id: getTabId(), name, avatar: user.avatar, isMe: false, ready: false, lastSeen: Date.now(), joinedAt: Date.now() };
};

export const makeBot = (idx: number): RoomPlayer => ({
  id: uid("bot"), name: ["Pixel", "Turbo", "Echo", "Nova", "Blip", "Zap", "Mochi"][idx % 7] + " 🤖".replace(" 🤖", ""),
  avatar: { emoji: ["🤖", "👾", "🐙", "🦄", "🐸", "🐼", "🦊"][idx % 7], color: AVATAR_COLORS[(idx + 2) % AVATAR_COLORS.length] },
  isBot: true, ready: true, lastSeen: Date.now(), joinedAt: Date.now() + idx,
});

export const inviteLink = (code: string) => (typeof window === "undefined" ? "" : `${window.location.origin}/room/join?code=${code}`);

export const roomEmoji = (r: Room) => r.name.match(/\p{Extended_Pictographic}/u)?.[0] ?? "🎉";
export { AVATAR_EMOJIS };
