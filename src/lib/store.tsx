"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import type { AccentKey, Friend, GameResult, Notif, Session, Settings, Stats, User } from "@/types";
import { ACCENTS } from "@/config/theme";
import { ACHIEVEMENTS } from "@/config/achievements";
import { DEFAULT_SETTINGS, EMPTY_STATS, SEED_FRIENDS, SEED_NOTIFS } from "@/lib/seed";
import { configureSound } from "@/lib/sound";
import { uid } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { gameById } from "@/config/games";
import { syncStats, upsertFromApp, userKey } from "@/lib/moderation";
import { badgeProgress } from "@/config/badges";
import { getContent } from "@/lib/content";
import { addDaily, fetchMyServerTotal, pushScore } from "@/lib/leaderboard";
import { supabase } from "@/lib/supabase";

type State = {
  ready: boolean;
  onboarded: boolean;
  user: User | null;
  settings: Settings;
  friends: Friend[];
  notifs: Notif[];
  stats: Stats;
  session: Session | null;
  lastResult: GameResult | null;
  recentCodes: string[];
};

const initial: State = {
  ready: false, onboarded: false, user: null, settings: DEFAULT_SETTINGS, friends: SEED_FRIENDS,
  notifs: SEED_NOTIFS, stats: EMPTY_STATS, session: null, lastResult: null, recentCodes: [],
};

type Action =
  | { t: "hydrate"; s: Partial<State> }
  | { t: "set"; p: Partial<State> }
  | { t: "settings"; p: Partial<Settings> }
  | { t: "user"; p: Partial<User> }
  | { t: "result"; result: GameResult; stats: Stats; notifs: Notif[] }
  | { t: "stats"; stats: Stats; notifs: Notif[] }
  | { t: "raise"; points: number };

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case "hydrate": return { ...s, ...a.s, ready: true };
    case "set": return { ...s, ...a.p };
    case "settings": return { ...s, settings: { ...s.settings, ...a.p } };
    case "user": return s.user ? { ...s, user: { ...s.user, ...a.p } } : s;
    case "result": return { ...s, lastResult: a.result, stats: a.stats, notifs: [...a.notifs, ...s.notifs] };
    case "stats": return { ...s, stats: { ...a.stats, points: Math.max(a.stats.points, s.stats.points) }, notifs: [...a.notifs, ...s.notifs] };
    case "raise": return a.points > s.stats.points ? { ...s, stats: { ...s.stats, points: a.points } } : s; // points only ever go up
  }
}

const KEY = "pokiplay.state.v1";

/** Award every admin-defined badge whose mission is complete (bonus points can chain into more badges). */
function awardBadges(start: Stats): { stats: Stats; notifs: Notif[]; bonus: number } {
  const defs = getContent().badges.filter((b) => b.enabled);
  let stats = start;
  const notifs: Notif[] = [];
  let bonus = 0;
  for (let pass = 0; pass < 4; pass++) {
    const dates = stats.badgeDates ?? {};
    const fresh = defs.filter((b) => !dates[b.id] && badgeProgress(b, stats) >= b.target);
    if (!fresh.length) break;
    const now = Date.now();
    const add = fresh.reduce((n, b) => n + Math.max(0, b.bonus), 0);
    bonus += add;
    stats = { ...stats, points: stats.points + add, daily: addDaily(stats.daily, add), badgeDates: { ...dates, ...Object.fromEntries(fresh.map((b) => [b.id, now])) } };
    fresh.forEach((b) => notifs.push({ id: uid("n"), kind: "achievement", title: `Badge unlocked: ${b.name}`, body: b.reward ? `${b.mission} · Reward: ${b.reward}` : b.mission, at: now, read: false }));
  }
  return { stats, notifs, bonus };
}

type Ctx = State & {
  finishOnboarding: () => void;
  login: (u: { username: string; email: string; verified?: boolean }) => void;
  guest: () => void;
  logout: () => void;
  updateUser: (p: Partial<User>) => void;
  updateSettings: (p: Partial<Settings>) => void;
  toggleFavourite: (gameId: string) => void;
  startSession: (s: Session) => void;
  recordResult: (r: Omit<GameResult, "newAchievements">) => GameResult;
  syncBadges: () => void;
  setLastResult: (r: GameResult | null) => void;
  markRead: (id: string, read?: boolean) => void;
  markAllRead: () => void;
  respondFriend: (id: string, accept: boolean) => void;
  addFriend: (username: string) => boolean;
  removeFriend: (id: string) => void;
  pushNotif: (n: Omit<Notif, "id" | "at" | "read">) => void;
  rememberCode: (code: string) => void;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<State>;
        dispatch({ t: "hydrate", s: { ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings, notif: { ...DEFAULT_SETTINGS.notif, ...p.settings?.notif } }, session: null } });
        return;
      }
    } catch { /* ignore corrupted storage */ }
    dispatch({ t: "hydrate", s: {} });
  }, []);

  useEffect(() => {
    if (!state.ready) return;
    const { ready, session, ...persist } = state;
    void ready; void session;
    try { localStorage.setItem(KEY, JSON.stringify(persist)); } catch { /* quota */ }
  }, [state]);

  // Moderation: register the player for the admin panel. Bans are shown by <BanGate/> (full-screen, cannot be closed).
  const uEmail = state.user?.email, uName = state.user?.username;
  useEffect(() => {
    if (!state.ready || !uEmail || !uName) return;
    upsertFromApp({ email: uEmail, username: uName, avatar: state.user!.avatar, emailVerified: state.user!.verified });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ready, uEmail, uName]);

  // Signed-in (Supabase) players: if the server holds more points than this device (new phone, cleared browser), raise ours to match.
  useEffect(() => {
    if (!state.ready || !state.user || !supabase) return;
    let alive = true;
    void fetchMyServerTotal().then((t) => { if (alive && t && t.points > 0) dispatch({ t: "raise", points: t.points }); });
    return () => { alive = false; };
  }, [state.ready, state.user?.username]); // eslint-disable-line react-hooks/exhaustive-deps

  // apply settings to the document
  const st = state.settings;
  useEffect(() => {
    configureSound({ sound: st.sound, haptics: st.haptics, volume: st.volume });
    const a = ACCENTS[st.accent] ?? ACCENTS.brand;
    const r = document.documentElement;
    r.style.setProperty("--accent", a.solid);
    r.style.setProperty("--accent-ink", a.ink);
    r.style.setProperty("--font-scale", st.largeText ? "1.12" : "1");
    r.classList.toggle("reduce-motion", st.reduceMotion);
    document.body.classList.toggle("soft-bg", st.softBg);
    document.body.classList.toggle("high-contrast", st.highContrast);
  }, [st]);

  const finishOnboarding = useCallback(() => dispatch({ t: "set", p: { onboarded: true } }), []);
  const login: Ctx["login"] = useCallback((u) => {
    dispatch({
      t: "set",
      p: {
        onboarded: true,
        user: {
          id: "me", username: u.username, email: u.email, bio: "Here to play, laugh and repeat.",
          avatar: { emoji: "😎", color: "brand" }, joined: new Date().toISOString(), favourites: ["reaction-race"], verified: u.verified ?? true,
        },
      },
    });
  }, []);
  const guest = useCallback(() => login({ username: "Guest" + Math.floor(Math.random() * 900 + 100), email: "guest@pokiplay.app" }), [login]);
  const logout = useCallback(() => dispatch({ t: "set", p: { user: null, session: null } }), []);
  const updateUser = useCallback((p: Partial<User>) => dispatch({ t: "user", p }), []);
  const updateSettings = useCallback((p: Partial<Settings>) => dispatch({ t: "settings", p }), []);
  const toggleFavourite = useCallback((id: string) => {
    if (!state.user) return;
    const f = state.user.favourites;
    dispatch({ t: "user", p: { favourites: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] } });
  }, [state.user]);
  const startSession = useCallback((s: Session) => dispatch({ t: "set", p: { session: s } }), []);
  const setLastResult = useCallback((r: GameResult | null) => dispatch({ t: "set", p: { lastResult: r } }), []);

  const recordResult: Ctx["recordResult"] = useCallback((r) => {
    const me = r.players.find((p) => p.isMe);
    const ranking = [...r.players].sort((a, b) => (r.scores[b.id] ?? 0) - (r.scores[a.id] ?? 0));
    const top = r.scores[ranking[0]?.id] ?? 0;
    const myScore = me ? r.scores[me.id] ?? 0 : 0;
    const iWon = !!me && myScore === top && (top > 0 || r.players.length === 1);
    const rank = me ? ranking.findIndex((p) => p.id === me.id) + 1 : 0;
    const prev = state.stats.perGame[r.gameId] ?? { played: 0, wins: 0, best: 0 };
    const stats: Stats = {
      ...state.stats,
      played: state.stats.played + 1,
      wins: state.stats.wins + (iWon ? 1 : 0),
      points: state.stats.points + Math.max(0, myScore),
      daily: addDaily(state.stats.daily, myScore),
      perGame: { ...state.stats.perGame, [r.gameId]: { played: prev.played + 1, wins: prev.wins + (iWon ? 1 : 0), best: Math.max(prev.best, myScore) } },
      recent: [{ gameId: r.gameId, at: r.at, rank, score: myScore, players: r.players.length }, ...state.stats.recent].slice(0, 12),
      recentPlayers: Array.from(new Set([...r.players.filter((p) => !p.isMe).map((p) => p.name), ...state.stats.recentPlayers])).slice(0, 12),
      achievements: [...state.stats.achievements],
    };
    const fresh = ACHIEVEMENTS.filter((a) => !stats.achievements.includes(a.id) && a.test(stats, { players: r.players.length, bestScore: myScore }));
    stats.achievements = [...stats.achievements, ...fresh.map((a) => a.id)];
    const notifs: Notif[] = fresh.map((a) => ({ id: uid("n"), kind: "achievement", title: `Achievement unlocked: ${a.title}`, body: a.desc, at: Date.now(), read: false }));
    const g = gameById(r.gameId);
    if (g) notifs.push({ id: uid("n"), kind: "game", title: `${g.title} finished`, body: iWon ? `You won with ${myScore} points!` : `You finished #${rank} with ${myScore} points.`, at: Date.now(), read: false });
    const aw = awardBadges(stats); // admin-defined badges
    notifs.push(...aw.notifs);
    const result: GameResult = { ...r, newAchievements: fresh.map((a) => a.id) };
    dispatch({ t: "result", result, stats: aw.stats, notifs });
    void pushScore(r.gameId, myScore, rank, r.players.length); // shared leaderboard (Supabase accounts only)
    if (aw.bonus > 0) void pushScore("badge-bonus", aw.bonus, 0, 1);
    if (state.user) syncStats(userKey(state.user.email, state.user.username), { played: aw.stats.played, wins: aw.stats.wins, points: aw.stats.points });
    return result;
  }, [state.stats, state.user]);

  const syncBadges = useCallback(() => { const aw = awardBadges(state.stats); if (aw.notifs.length) { dispatch({ t: "stats", stats: aw.stats, notifs: aw.notifs }); if (aw.bonus > 0) void pushScore("badge-bonus", aw.bonus, 0, 1); } }, [state.stats]);

  const markRead = useCallback((id: string, read = true) => dispatch({ t: "set", p: { notifs: state.notifs.map((n) => (n.id === id ? { ...n, read } : n)) } }), [state.notifs]);
  const markAllRead = useCallback(() => dispatch({ t: "set", p: { notifs: state.notifs.map((n) => ({ ...n, read: true })) } }), [state.notifs]);
  const pushNotif: Ctx["pushNotif"] = useCallback((n) => dispatch({ t: "set", p: { notifs: [{ ...n, id: uid("n"), at: Date.now(), read: false }, ...state.notifs] } }), [state.notifs]);

  const respondFriend = useCallback((id: string, accept: boolean) => {
    dispatch({ t: "set", p: { friends: accept ? state.friends.map((f) => (f.id === id ? { ...f, status: "friend" as const } : f)) : state.friends.filter((f) => f.id !== id) } });
    toast(accept ? "Friend added" : "Request declined", accept ? "🎉" : "👋");
  }, [state.friends]);
  const addFriend = useCallback((username: string) => {
    const name = username.trim();
    if (!name || state.friends.some((f) => f.username.toLowerCase() === name.toLowerCase())) return false;
    const emojis = ["🦊", "🐼", "🐸", "🦁", "🐧", "🐵"];
    const colors: AccentKey[] = ["blue", "coral", "orange", "violet", "aqua"];
    const f: Friend = { id: uid("f"), username: name, avatar: { emoji: emojis[name.length % emojis.length], color: colors[name.length % colors.length] }, online: false, status: "sent", lastSeen: "Request sent" };
    dispatch({ t: "set", p: { friends: [f, ...state.friends] } });
    return true;
  }, [state.friends]);
  const removeFriend = useCallback((id: string) => dispatch({ t: "set", p: { friends: state.friends.filter((f) => f.id !== id) } }), [state.friends]);
  const rememberCode = useCallback((code: string) => dispatch({ t: "set", p: { recentCodes: [code, ...state.recentCodes.filter((c) => c !== code)].slice(0, 4) } }), [state.recentCodes]);

  const value = useMemo<Ctx>(() => ({
    ...state, finishOnboarding, login, guest, logout, updateUser, updateSettings, toggleFavourite, startSession,
    recordResult, syncBadges, setLastResult, markRead, markAllRead, respondFriend, addFriend, removeFriend, pushNotif, rememberCode,
  }), [state, finishOnboarding, login, guest, logout, updateUser, updateSettings, toggleFavourite, startSession, recordResult, syncBadges, setLastResult, markRead, markAllRead, respondFriend, addFriend, removeFriend, pushNotif, rememberCode]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
