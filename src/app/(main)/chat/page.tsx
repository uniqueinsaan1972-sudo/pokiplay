"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import "@fontsource-variable/nunito";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Tick } from "@/components/cards/Tick";
import { EmptyState } from "@/components/cards/ui";
import { chatList, isOnline, type ChatItem } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
import { friendRemove, toAvatar } from "@/lib/profile";
import { PlayerSheet } from "@/components/modals/PlayerSheet";
import { blockUser, clearChat, reportPlayer } from "@/lib/safety";
import { useLongPress } from "@/lib/long-press";
import { useApp } from "@/lib/store";
import { toast } from "@/lib/toast";
import { cn, timeAgo } from "@/lib/utils";

const FONT = { fontFamily: "'Nunito Variable', ui-sans-serif, system-ui, sans-serif" };
const clock = (iso: string) => { const d = new Date(iso), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : timeAgo(d.getTime()); };

function ChatRow({ c, onMenu }: { c: ChatItem; onMenu: (c: ChatItem) => void }) {
  const lp = useLongPress(() => onMenu(c));
  return (
    <li>
      <Link href={`/chat/${c.other_id}`} {...lp} className="flex items-center gap-3 rounded-[22px] px-2 py-2.5 transition active:bg-soft md:hover:bg-soft">
                <Avatar avatar={toAvatar(c.avatar_emoji, c.avatar_color, c.avatar_url)} size={56} online={isOnline(c.last_seen)} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1 text-[16.5px] font-extrabold"><span className="truncate">{c.username}</span>{c.verified && <Tick size={16} />}</span>{c.last_at && <span className={cn("shrink-0 text-[12px] font-bold", c.unread ? "text-[#2563EB]" : "text-ink2")}>{clock(c.last_at)}</span>}</span>
                  <span className="mt-0.5 flex items-center justify-between gap-2"><span className={cn("truncate text-[14.5px]", c.unread ? "font-bold text-ink" : "text-ink2")}>{c.last_body ? `${c.last_from_me ? "You: " : ""}${c.last_body}` : "Say hi 👋"}</span>{c.unread > 0 && <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-[#3B82F6] px-1.5 text-[12px] font-extrabold text-white">{c.unread}</span>}</span>
                </span>
              </Link>
    </li>
  );
}

// Chats: one row per friend, newest message first (Telegram style). Hold a chat for block / report / unfriend / delete chat.
export default function Chats() {
  const [list, setList] = useState<ChatItem[] | null | undefined>(undefined);
  const [q, setQ] = useState("");
  const { user } = useApp();
  const [sel, setSel] = useState<ChatItem | null>(null);
  const reload = async () => setList(await chatList());
  const fail = (e?: string) => { toast(e ?? "Something went wrong", "⚠️"); return false; };
  const handlers = sel ? {
    deleteChat: async () => { const r = await clearChat(sel.other_id); if (!r.ok) return fail(r.error); await reload(); return true; },
    unfriend: async () => { await friendRemove(sel.other_id); await reload(); return true; },
    block: async () => { const r = await blockUser(sel.other_id); if (!r.ok) return fail(r.error); await reload(); return true; },
    report: async (reason: string, details: string) => { const r = await reportPlayer(sel.username, user?.username ?? "Player", reason, details); return r.ok ? true : fail(r.error); },
  } : {};
  useEffect(() => { let alive = true; const load = async () => { const r = await chatList(); if (alive) setList(r); }; void load(); const t = setInterval(load, 6000); return () => { alive = false; clearInterval(t); }; }, []);
  const rows = useMemo(() => (list ?? []).filter((c) => c.username.toLowerCase().includes(q.trim().toLowerCase())), [list, q]);

  return (
    <div className="mx-auto max-w-2xl" style={FONT}>
      <PlayerSheet player={sel ? { id: sel.other_id, name: sel.username, avatar: toAvatar(sel.avatar_emoji, sel.avatar_color, sel.avatar_url), verified: sel.verified } : null} onClose={() => setSel(null)} h={handlers} />
      <PageHeading title="Chats" sub="Message your friends." right={<Link href="/friends" className="grid h-11 w-11 place-items-center rounded-full bg-soft active:scale-90" aria-label="Find friends"><UserPlus className="h-5 w-5" aria-hidden /></Link>} />
      {!supabase && <EmptyState emoji="💬" title="Chat needs the online version" body="Connect Supabase to chat with friends." />}
      {supabase && list === null && <p className="mb-4 rounded-2xl bg-coral-tint p-3 text-[13.5px] font-bold text-[#B8262E]">Chat isn't set up on the server yet. Admin: run <span className="font-mono">supabase/migration-3.sql</span> in the Supabase SQL Editor.</p>}
      {supabase && list && list.length === 0 && <EmptyState emoji="🤝" title="No friends to chat with yet" body="Add a friend by their player ID, then say hi." />}
      {list && list.length > 0 && (
        <>
          <div className="relative mb-3"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink2" aria-hidden /><input aria-label="Search chats" className="h-12 w-full rounded-full bg-soft pl-12 pr-4 text-[15.5px] font-semibold outline-none focus:ring-2 focus:ring-brand" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <ul>{rows.map((c) => (
            <ChatRow key={c.other_id} c={c} onMenu={setSel} />))}</ul>
          {rows.length === 0 && <p className="mt-6 text-center text-ink2">No chat with that name.</p>}
        </>
      )}
    </div>
  );
}
