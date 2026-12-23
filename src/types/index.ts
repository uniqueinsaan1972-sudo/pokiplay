export type AccentKey = "brand" | "yellow" | "blue" | "coral" | "orange" | "violet" | "aqua";

export type AvatarSpec = { emoji: string; color: AccentKey; photo?: string }; // photo = small data URL picked from the gallery

export type Player = {
  id: string;
  name: string;
  avatar: AvatarSpec;
  isBot?: boolean;
  isMe?: boolean;
  tint?: string; // finger game: this player's colour (hex)
  tintName?: string;
};

export type Category = "Touch" | "Voice" | "Brain" | "Word" | "Party" | "Battle";
export type Permission = "mic" | "camera" | "audio";

export type GameMeta = {
  id: string;
  title: string;
  tagline: string;
  desc: string;
  category: Category;
  color: AccentKey;
  min: number;
  max: number;
  minutes: number;
  emoji: string;
  extras: [string, string, string];
  motif: "rings" | "grid" | "waves" | "dots" | "burst" | "stripes" | "blobs" | "zigzag";
  permissions: Permission[];
  howTo: string[];
  rounds: number; // default turns per player
  oneShot?: boolean; // everyone plays together in a single turn (no rounds, no passing the phone)
  botMax: number;
  tag?: "popular" | "new" | "added";
};

export type User = {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: AvatarSpec;
  joined: string;
  favourites: string[];
  verified: boolean;
  badge?: string; // id of the badge shown on the profile picture
  frame?: string; // id of the equipped avatar frame
  uid?: number; // public player number (admin = 1, then 2, 3, 4 …)
  showAvatar?: boolean; // show my picture to other players on the leaderboard (default on)
  authId?: string; // Supabase account id
  tick?: boolean; // blue verified tick (given by the admin)
  giftFrames?: string[]; // frames the admin gifted
};

export type Friend = {
  id: string;
  username: string;
  avatar: AvatarSpec;
  online: boolean;
  status: "friend" | "request" | "recent" | "sent";
  lastSeen?: string;
  bio?: string;
};

export type NotifKind = "friend" | "room" | "game" | "achievement" | "system";
export type Notif = {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  at: number;
  read: boolean;
  action?: { label: string; href?: string; friendId?: string };
};

export type Settings = {
  sound: boolean;
  volume: number;
  haptics: boolean;
  reduceMotion: boolean;
  accent: AccentKey;
  softBg: boolean;
  largeText: boolean;
  highContrast: boolean;
  profileVisibility: "everyone" | "friends";
  showOnline: boolean;
  roomInvites: "everyone" | "friends";
  notif: { friends: boolean; rooms: boolean; games: boolean; achievements: boolean; system: boolean };
};

export type GameStat = { played: number; wins: number; best: number };
export type RecentPlay = { gameId: string; at: number; rank: number; score: number; players: number };
export type Stats = {
  played: number;
  wins: number;
  points: number;
  perGame: Record<string, GameStat>;
  achievements: string[];
  recent: RecentPlay[];
  recentPlayers: string[];
  badgeDates?: Record<string, number>; // badge id -> when it was earned
  daily?: Record<string, number>; // "YYYY-MM-DD" (local day) -> points earned that day; feeds daily/weekly/monthly boards
};

export type LogEntry = { round: number; playerId: string; pts: number; note?: string };
export type GameResult = {
  gameId: string;
  players: Player[];
  scores: Record<string, number>;
  log: LogEntry[];
  rounds: number;
  roomCode?: string;
  at: number;
  newAchievements: string[];
};

export type Session = { gameId: string; players: Player[]; rounds: number };

export type RoomPlayer = Player & { ready: boolean; lastSeen: number; joinedAt: number };
export type Room = {
  code: string;
  name: string;
  gameId: string;
  maxPlayers: number;
  isPublic: boolean;
  hostId: string;
  status: "lobby" | "playing" | "finished";
  rounds: number;
  players: RoomPlayer[];
  createdAt: number;
  live?: { round: number; turnPlayerId: string; scores: Record<string, number> };
  result?: GameResult;
  runId?: number;
  rev?: number; // time of the last host-side change (settings, status, bots); newest wins when devices sync
  gone?: Record<string, number>; // players who left / were removed (id -> time), so a stale copy cannot bring them back
};
