import type { Friend, Notif, Settings, Stats } from "@/types";

export const DEFAULT_SETTINGS: Settings = {
  sound: true, volume: 0.7, haptics: true, reduceMotion: false, accent: "brand", softBg: false,
  largeText: false, highContrast: false, profileVisibility: "everyone", showOnline: true, roomInvites: "friends",
  notif: { friends: true, rooms: true, games: true, achievements: true, system: true },
};

export const EMPTY_STATS: Stats = { played: 0, wins: 0, points: 0, perGame: {}, achievements: [], recent: [], recentPlayers: [] };

export const SEED_FRIENDS: Friend[] = [
  { id: "f1", username: "Maya", avatar: { emoji: "🦊", color: "orange" }, online: true, status: "friend", bio: "Reaction Race champion" },
  { id: "f2", username: "Zayn", avatar: { emoji: "🐼", color: "blue" }, online: true, status: "friend", bio: "Word Chain addict" },
  { id: "f3", username: "Luna", avatar: { emoji: "🦄", color: "violet" }, online: false, status: "friend", lastSeen: "2h ago" },
  { id: "f4", username: "Kai", avatar: { emoji: "🐙", color: "aqua" }, online: true, status: "friend", bio: "Act & Guess legend" },
  { id: "f5", username: "Ava", avatar: { emoji: "🐸", color: "brand" }, online: false, status: "friend", lastSeen: "Yesterday" },
  { id: "r1", username: "Noor", avatar: { emoji: "🐯", color: "coral" }, online: true, status: "request" },
  { id: "r2", username: "Omar", avatar: { emoji: "🧢", color: "blue" }, online: false, status: "request" },
  { id: "x1", username: "Ravi", avatar: { emoji: "👾", color: "violet" }, online: false, status: "recent", lastSeen: "Played Number Battle" },
  { id: "x2", username: "Sofia", avatar: { emoji: "🌈", color: "coral" }, online: true, status: "recent", lastSeen: "Played Emoji Decoder" },
];

const now = Date.now();
export const SEED_NOTIFS: Notif[] = [
  { id: "n1", kind: "friend", title: "Noor wants to be friends", body: "Accept to see each other online and invite to rooms.", at: now - 5 * 60e3, read: false, action: { label: "View request", href: "/friends?tab=requests" } },
  { id: "n2", kind: "room", title: "Maya invited you to a room", body: "“Friday Night” · Reaction Race · code FRIDAY", at: now - 22 * 60e3, read: false, action: { label: "Join room", href: "/room/join?code=FRIDAY" } },
  { id: "n3", kind: "game", title: "Zayn beat your Word Chain score", body: "He scored 41 points last night. Rematch?", at: now - 3 * 3600e3, read: false, action: { label: "Play Word Chain", href: "/games/word-chain" } },
  { id: "n4", kind: "achievement", title: "Achievement unlocked: First Steps", body: "Finish your first game to earn this badge.", at: now - 26 * 3600e3, read: true },
  { id: "n5", kind: "system", title: "Welcome to POKIPLAY", body: "Create a room, invite friends and play 17 mini-games.", at: now - 48 * 3600e3, read: true },
];
