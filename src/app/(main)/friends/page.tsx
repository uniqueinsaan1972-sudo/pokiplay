"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronRight, Copy, Search, Share2, UserPlus, X } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Button, LinkButton } from "@/components/buttons/Button";
import { EmptyState, Segmented, SectionHeader, inputCls } from "@/components/cards/ui";
import { useApp } from "@/lib/store";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";
import { Tick } from "@/components/cards/Tick";
import { PlayerSheet, type SheetPlayer } from "@/components/modals/PlayerSheet";
import { useLongPress } from "@/lib/long-press";
import { blockUser, clearChat, reportPlayer } from "@/lib/safety";
import { findPlayers, fmtUid, friendRemove, friendRequest, friendRespond, listFriends, toAvatar, type PlayerHit } from "@/lib/profile";
import type { Friend } from "@/types";

// PAGE 12 — Friends
type Tab = "friends" | "requests" | "recent";


/** A friend in the list: tap = open the chat, hold (or right-click) = block / report / unfriend / delete chat. */
function FriendItem({ h, onMenu }: { h: PlayerHit; onMenu: (h: PlayerHit) => void }) {
  const lp = useLongPress(() => onMenu(h));
  return (
    <li>
      <Link href={`/chat/${h.user_id}`} {...lp} aria-label={`Chat with ${h.username}. Hold for more options.`} className="flex items-center gap-3 rounded-[22px] bg-soft p-3 transition duration-100 active:scale-[0.985] active:bg-[#EEF1F4]">
        <Avatar avatar={toAvatar(h.avatar_emoji, h.avatar_color, h.avatar_url)} size={52} />
        <div className="min-w-0 flex-1"><p className="truncate text-[16.5px] font-extrabold">{h.username}{h.verified && <Tick size={16} className="ml-1" />}</p><p className="font-mono text-[12.5px] font-bold text-ink2">#{fmtUid(h.uid_num)}</p></div>
        <ChevronRight className="h-5 w-5 shrink-0 text-ink2" aria-hidden />
      </Link>
    </li>
  );
}

/** Real friends (Supabase): find players by UID or username, send / accept requests. */
function RealFriends() {
  const { user } = useApp();
  type T = "friends" | "requests" | "find";
  const [tab, setTab] = useState<T>("friends");
  const [list, setList] = useState<PlayerHit[] | null | undefined>(undefined); // undefined = loading, null = server not set up
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PlayerHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const [sel, setSel] = useState<PlayerHit | null>(null);
  const load = useCallback(async () => setList(await listFriends()), []);
  useEffect(() => { void load(); const t = window.setInterval(load, 20000); return () => window.clearInterval(t); }, [load]);
  const friends = (list ?? []).filter((f) => f.status === "friend");
  const incoming = (list ?? []).filter((f) => f.status === "incoming");
  const outgoing = (list ?? []).filter((f) => f.status === "outgoing");
  const search = async () => { if (!q.trim()) return; setBusy(true); setHits(await findPlayers(q)); setBusy(false); };
  const act = async (fn: () => Promise<unknown>, msg?: string) => { await fn(); await load(); if (hits) setHits(await findPlayers(q)); if (msg) toast(msg, "✅"); };
  const av = (h: PlayerHit) => toAvatar(h.avatar_emoji, h.avatar_color, h.avatar_url);
  const fail = (e?: string) => { toast(e ?? "Something went wrong", "⚠️"); return false; };
  const sheetPlayer: SheetPlayer | null = sel ? { id: sel.user_id, name: sel.username, sub: `#${fmtUid(sel.uid_num)}`, avatar: av(sel), verified: sel.verified } : null;
  const handlers = sel ? {
    chat: () => router.push(`/chat/${sel.user_id}`),
    deleteChat: async () => { const r = await clearChat(sel.user_id); return r.ok ? true : fail(r.error); },
    unfriend: async () => { await friendRemove(sel.user_id); await load(); return true; },
    block: async () => { const r = await blockUser(sel.user_id); if (!r.ok) return fail(r.error); await load(); return true; },
    report: async (reason: string, details: string) => { const r = await reportPlayer(sel.username, user?.username ?? "Player", reason, details); return r.ok ? true : fail(r.error); },
  } : {};
  const Row = ({ h, children }: { h: PlayerHit; children: React.ReactNode }) => (
    <li className="flex items-center gap-3 rounded-[22px] bg-soft p-3">
      <Avatar avatar={av(h)} size={50} />
      <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-extrabold">{h.username}{h.verified && <Tick size={16} className="ml-1" />}</p><p className="font-mono text-[12.5px] font-bold text-ink2">#{fmtUid(h.uid_num)}</p></div>
      {children}
    </li>
  );
  const invite = async () => {
    const url = `${location.origin}/auth/signup`;
    try { if (navigator.share) await navigator.share({ title: "Play POKIPLAY with me", text: `Join me on POKIPLAY! My player ID is ${fmtUid(user?.uid)}`, url }); else { await navigator.clipboard.writeText(url); toast("Invite link copied", "🔗"); } } catch { /* cancelled */ }
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Friends" sub="Find players by their ID or username." right={<Button variant="dark" size="sm" icon={<Share2 className="h-4 w-4" />} onClick={invite}>Invite</Button>} />
      {user?.uid ? <button onClick={() => { void navigator.clipboard?.writeText(fmtUid(user.uid)); toast("Your player ID is copied", "📋"); }} className="mb-4 flex w-full items-center justify-between rounded-[22px] bg-brand-tint px-4 py-3 text-left active:scale-[0.99]"><span><span className="block text-[12.5px] font-bold text-ink2">Your player ID (share it with friends)</span><span className="font-mono text-[22px] font-bold">{fmtUid(user.uid)}</span></span><Copy className="h-5 w-5 text-ink2" aria-hidden /></button> : null}
      <Segmented<T> value={tab} onChange={setTab} className="mb-5" options={[{ id: "friends", label: `Friends${friends.length ? ` (${friends.length})` : ""}` }, { id: "requests", label: `Requests${incoming.length ? ` (${incoming.length})` : ""}` }, { id: "find", label: "Find players" }]} />
      {list === null && <p className="mb-4 rounded-2xl bg-coral-tint p-3 text-[13.5px] font-bold text-[#B8262E]">Friends aren't set up on the server yet. Admin: run <span className="font-mono">supabase/migration-2.sql</span> once in the Supabase SQL Editor.</p>}

      {tab === "friends" && (friends.length === 0 && outgoing.length === 0 ? <EmptyState emoji="🤝" title="No friends yet" body="Open “Find players” and search by player ID or username." /> : (
        <div className="space-y-5">
          {friends.length > 0 && <><ul className="space-y-2.5">{friends.map((f) => <FriendItem key={f.user_id} h={f} onMenu={setSel} />)}</ul><p className="text-center text-[12.5px] font-semibold text-ink2">Tap a friend to chat · hold for block, report, unfriend</p></>}
          {outgoing.length > 0 && <section><SectionHeader title="Waiting for a reply" /><ul className="space-y-2.5">{outgoing.map((f) => <Row key={f.user_id} h={f}><Button size="sm" variant="ghost" onClick={() => act(() => friendRemove(f.user_id))}>Cancel</Button></Row>)}</ul></section>}
        </div>))}

      {tab === "requests" && (incoming.length === 0 ? <EmptyState emoji="📭" title="No requests" body="When someone adds you, it shows up here." /> : (
        <ul className="space-y-2.5">{incoming.map((f) => (
          <Row key={f.user_id} h={f}>
            <button aria-label={`Decline ${f.username}`} onClick={() => act(() => friendRespond(f.user_id, false))} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90"><X className="h-5 w-5" /></button>
            <button aria-label={`Accept ${f.username}`} onClick={() => act(() => friendRespond(f.user_id, true), `You and ${f.username} are friends`)} className="grid h-11 w-11 place-items-center rounded-full bg-accent shadow-card active:scale-90"><Check className="h-5 w-5" strokeWidth={3} /></button>
          </Row>))}</ul>))}

      <PlayerSheet player={sheetPlayer} onClose={() => setSel(null)} h={handlers} />

      {tab === "find" && (
        <div className="space-y-4">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void search(); }}>
            <div className="relative flex-1"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink2" aria-hidden /><input aria-label="Search by player ID or username" className={`${inputCls} h-12 pl-12`} placeholder="Player ID or username" value={q} onChange={(e) => setQ(e.target.value)} maxLength={20} autoCapitalize="none" /></div>
            <Button type="submit" variant="dark" loading={busy}>Search</Button>
          </form>
          {hits && hits.length === 0 && <EmptyState emoji="🔍" title="No player found" body="Check the ID or username and try again." />}
          {hits && hits.length > 0 && <ul className="space-y-2.5">{hits.map((h) => (
            <Row key={h.user_id} h={h}>
              {h.relation === "friend" ? <span className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold text-ink2">Friends ✓</span>
                : h.relation === "outgoing" ? <span className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold text-ink2">Requested</span>
                : h.relation === "incoming" ? <Button size="sm" variant="primary" onClick={() => act(() => friendRespond(h.user_id, true), "Friends!")}>Accept</Button>
                : <Button size="sm" variant="dark" icon={<UserPlus className="h-4 w-4" />} onClick={() => act(() => friendRequest(h.user_id), `Request sent to ${h.username}`)}>Add</Button>}
            </Row>))}</ul>}
        </div>
      )}
    </div>
  );
}

function FriendsView() {
  const sp = useSearchParams();
  const { friends, respondFriend, addFriend, removeFriend, stats } = useApp();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) || "friends");
  const [q, setQ] = useState("");
  const [add, setAdd] = useState("");

  const requests = friends.filter((f) => f.status === "request");
  const mine = friends.filter((f) => f.status === "friend" || f.status === "sent");
  const recent = friends.filter((f) => f.status === "recent");
  const match = (f: Friend) => f.username.toLowerCase().includes(q.toLowerCase());
  const onlineFriends = mine.filter((f) => f.online && match(f));
  const offlineFriends = mine.filter((f) => !f.online && match(f));

  const invite = async () => {
    const url = `${location.origin}/auth/signup`;
    try { if (navigator.share) await navigator.share({ title: "Play POKIPLAY with me", text: "Join me on POKIPLAY!", url }); else { await navigator.clipboard.writeText(url); toast("Invite link copied", "🔗"); } } catch { /* cancelled */ }
  };

  const [selD, setSelD] = useState<Friend | null>(null);
  const Row = ({ f, children }: { f: Friend; children: React.ReactNode }) => (
    <li className="flex select-none items-center gap-3 rounded-[22px] bg-soft p-3 [-webkit-touch-callout:none]" onContextMenu={(e) => { if (f.status === "friend") { e.preventDefault(); setSelD(f); } }}>
      <Avatar avatar={f.avatar} size={52} online={f.status === "sent" ? undefined : f.online} />
      <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-extrabold">{f.username}</p><p className="truncate text-[13px] text-ink2">{f.online ? "Online now" : f.lastSeen ?? f.bio ?? "Offline"}</p></div>
      {children}
    </li>
  );

  const sheetD: SheetPlayer | null = selD ? { id: selD.id, name: selD.username, avatar: selD.avatar } : null;
  const handlersD = selD ? {
    unfriend: async () => { removeFriend(selD.id); return true; },
    report: async (reason: string, details: string) => { const r = await reportPlayer(selD.username, "Player", reason, details); if (!r.ok) toast(r.error ?? "Couldn't send", "⚠️"); return r.ok; },
  } : {};
  return (
    <div className="mx-auto max-w-3xl">
      <PlayerSheet player={sheetD} onClose={() => setSelD(null)} h={handlersD} />
      <PageHeading title="Friends" sub="Play together, climb together." right={<Button variant="dark" size="sm" icon={<Share2 className="h-4 w-4" />} onClick={invite}>Invite</Button>} />
      <Segmented<Tab> value={tab} onChange={setTab} className="mb-5" options={[{ id: "friends", label: `Friends` }, { id: "requests", label: `Requests${requests.length ? ` (${requests.length})` : ""}` }, { id: "recent", label: "Recent" }]} />

      {tab === "friends" && (
        <div className="space-y-6">
          <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink2" aria-hidden /><input aria-label="Search friends" className={`${inputCls} pl-12`} placeholder="Search friends" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (addFriend(add)) { toast(`Request sent to ${add.trim()}`, "📨"); setAdd(""); } else toast("Enter a new username", "🤔"); }}>
            <input aria-label="Add friend by username" className={`${inputCls} h-12`} placeholder="Add by username" value={add} onChange={(e) => setAdd(e.target.value)} maxLength={16} />
            <Button type="submit" variant="dark" icon={<UserPlus className="h-5 w-5" />}>Add</Button>
          </form>
          {onlineFriends.length > 0 && (<section><SectionHeader title={`Online · ${onlineFriends.length}`} /><ul className="space-y-2.5">{onlineFriends.map((f) => (
            <Row key={f.id} f={f}><LinkButton href="/room/create" size="sm" variant="primary">Invite</LinkButton></Row>))}</ul></section>)}
          {offlineFriends.length > 0 && (<section><SectionHeader title="Offline" /><ul className="space-y-2.5">{offlineFriends.map((f) => (
            <Row key={f.id} f={f}>{f.status === "sent" ? <span className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold text-ink2">Pending</span> : <Button size="sm" variant="ghost" aria-label={`Options for ${f.username}`} onClick={() => setSelD(f)}>Options</Button>}</Row>))}</ul></section>)}
          {onlineFriends.length + offlineFriends.length === 0 && <EmptyState emoji="🔍" title="No friends found" body="Try another name or add someone by username." />}
        </div>
      )}

      {tab === "requests" && (requests.length === 0 ? <EmptyState emoji="📭" title="No requests" body="When someone adds you, it shows up here." /> : (
        <ul className="space-y-2.5">{requests.map((f) => (
          <Row key={f.id} f={f}>
            <button aria-label={`Decline ${f.username}`} onClick={() => respondFriend(f.id, false)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card active:scale-90"><X className="h-5 w-5" /></button>
            <button aria-label={`Accept ${f.username}`} onClick={() => respondFriend(f.id, true)} className="grid h-11 w-11 place-items-center rounded-full bg-accent shadow-card active:scale-90"><Check className="h-5 w-5" strokeWidth={3} /></button>
          </Row>))}</ul>))}

      {tab === "recent" && (
        <div className="space-y-2.5">
          {recent.length === 0 && stats.recentPlayers.length === 0 ? <EmptyState emoji="🕒" title="No recent players" body="People you play with will appear here." /> : null}
          <ul className="space-y-2.5">{recent.map((f) => <Row key={f.id} f={f}><Button size="sm" variant="white" onClick={() => { respondFriend(f.id, true); }}>Add friend</Button></Row>)}</ul>
          {stats.recentPlayers.length > 0 && <><SectionHeader title="From your games" /><div className="flex flex-wrap gap-2">{stats.recentPlayers.map((n) => <span key={n} className="rounded-full bg-surface px-4 py-2 text-[14px] font-bold">{n}</span>)}</div></>}
        </div>
      )}
    </div>
  );
}
export default function Page() {
  const { user } = useApp();
  const real = !!supabase && !!user && user.email !== "guest@pokiplay.app";
  return <Suspense>{real ? <RealFriends /> : <FriendsView />}</Suspense>;
}
