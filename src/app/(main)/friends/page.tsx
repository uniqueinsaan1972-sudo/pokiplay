"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Search, Share2, UserPlus, X } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Button, LinkButton } from "@/components/buttons/Button";
import { EmptyState, Segmented, SectionHeader, inputCls } from "@/components/cards/ui";
import { useApp } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { Friend } from "@/types";

// PAGE 12 — Friends
type Tab = "friends" | "requests" | "recent";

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

  const Row = ({ f, children }: { f: Friend; children: React.ReactNode }) => (
    <li className="flex items-center gap-3 rounded-[22px] bg-soft p-3">
      <Avatar avatar={f.avatar} size={52} online={f.status === "sent" ? undefined : f.online} />
      <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-extrabold">{f.username}</p><p className="truncate text-[13px] text-ink2">{f.online ? "Online now" : f.lastSeen ?? f.bio ?? "Offline"}</p></div>
      {children}
    </li>
  );

  return (
    <div className="mx-auto max-w-3xl">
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
            <Row key={f.id} f={f}>{f.status === "sent" ? <span className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-extrabold text-ink2">Pending</span> : <Button size="sm" variant="ghost" onClick={() => { removeFriend(f.id); toast(`${f.username} removed`, "👋"); }}>Remove</Button>}</Row>))}</ul></section>)}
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
export default function Page() { return <Suspense><FriendsView /></Suspense>; }
