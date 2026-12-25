"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, CheckCheck, MoreVertical, SendHorizontal, Smile } from "lucide-react";
import "@fontsource-variable/nunito";
import { Avatar } from "@/components/cards/Avatar";
import { Tick } from "@/components/cards/Tick";
import { chatList, chatMarkRead, chatSend, chatThread, isOnline, type ChatItem, type Msg } from "@/lib/chat";
import { friendRemove, sessionUser, toAvatar } from "@/lib/profile";
import { PlayerSheet } from "@/components/modals/PlayerSheet";
import { blockUser, clearChat, reportPlayer } from "@/lib/safety";
import { toast } from "@/lib/toast";
import { cn, timeAgo } from "@/lib/utils";

const FONT = { fontFamily: "'Nunito Variable', ui-sans-serif, system-ui, sans-serif" };
const QUICK = ["😂", "🔥", "💀", "😭", "❤️", "👍", "🎮", "🤝", "😎", "🥳", "👀", "🙏"];
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const dayLabel = (iso: string) => { const d = new Date(iso), n = new Date(), y = new Date(); y.setDate(n.getDate() - 1); return d.toDateString() === n.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString([], { day: "numeric", month: "short", year: d.getFullYear() === n.getFullYear() ? undefined : "numeric" }); };

// One conversation, Telegram style: full screen, bubbles with ticks, quick emojis.
export default function Thread() {
  const other = String(useParams<{ id: string }>().id ?? "");
  const router = useRouter();
  const [me, setMe] = useState<string | null>(null);
  const [peer, setPeer] = useState<ChatItem | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [emoji, setEmoji] = useState(false);
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const pending = useRef<Msg[]>([]); // messages still being sent

  useEffect(() => { void sessionUser().then((u) => setMe(u?.id ?? null)); }, []);

  const refresh = useCallback(async () => {
    const [t, list] = await Promise.all([chatThread(other), chatList()]);
    if (t) setMsgs([...t, ...pending.current.filter((p) => !t.some((m) => m.from_id === p.from_id && m.body === p.body && Math.abs(Date.parse(m.created_at) - Date.parse(p.created_at)) < 15000))]);
    if (list) setPeer(list.find((c) => c.other_id === other) ?? null);
    setLoaded(true);
    if (t?.some((m) => m.from_id === other && !m.read_at) && document.visibilityState === "visible") void chatMarkRead(other);
  }, [other]);
  useEffect(() => { void refresh(); const t = setInterval(refresh, 2500); const v = () => { if (document.visibilityState === "visible") void refresh(); }; document.addEventListener("visibilitychange", v); return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); }; }, [refresh]);

  useLayoutEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [msgs, emoji]);
  const onScroll = () => { const el = box.current; if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; };

  const send = async (body = text) => {
    const b = body.trim(); if (!b || !me) return;
    setText(""); setEmoji(false); stick.current = true; if (input.current) input.current.style.height = "auto";
    const temp: Msg = { id: -Date.now(), from_id: me, to_id: other, body: b, created_at: new Date().toISOString(), read_at: null, sending: true };
    pending.current = [...pending.current, temp]; setMsgs((m) => [...m, temp]);
    const r = await chatSend(other, b);
    pending.current = pending.current.filter((p) => p.id !== temp.id);
    if (!r.ok) { toast(r.error ?? "Message not sent", "⚠️"); setMsgs((m) => m.map((x) => (x.id === temp.id ? { ...x, sending: false, failed: true } : x))); return; }
    await refresh();
  };
  const grow = (el: HTMLTextAreaElement) => { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 120) + "px"; };

  const items = useMemo(() => {
    const out: ({ kind: "day"; label: string; key: string } | { kind: "msg"; m: Msg; first: boolean; last: boolean; key: string })[] = [];
    msgs.forEach((m, i) => {
      const prev = msgs[i - 1], next = msgs[i + 1];
      if (!prev || dayLabel(prev.created_at) !== dayLabel(m.created_at)) out.push({ kind: "day", label: dayLabel(m.created_at), key: `d${m.id}` });
      const sameAsPrev = prev && prev.from_id === m.from_id && dayLabel(prev.created_at) === dayLabel(m.created_at);
      const sameAsNext = next && next.from_id === m.from_id && dayLabel(next.created_at) === dayLabel(m.created_at);
      out.push({ kind: "msg", m, first: !sameAsPrev, last: !sameAsNext, key: `m${m.id}` });
    });
    return out;
  }, [msgs]);

  const fail = (e?: string) => { toast(e ?? "Something went wrong", "⚠️"); return false; };
  const handlers = {
    deleteChat: async () => { const r = await clearChat(other); if (!r.ok) return fail(r.error); setMsgs([]); pending.current = []; await refresh(); return true; },
    unfriend: async () => { await friendRemove(other); router.replace("/friends"); return true; },
    block: async () => { const r = await blockUser(other); if (!r.ok) return fail(r.error); router.replace("/friends"); return true; },
    report: async (reason: string, details: string) => { const r = await reportPlayer(peer?.username ?? "Player", "Player", reason, details); return r.ok ? true : fail(r.error); },
  };
  const av = peer ? toAvatar(peer.avatar_emoji, peer.avatar_color, peer.avatar_url) : { emoji: "👤", color: "brand" as const };
  return (
    <div className="fixed inset-0 z-[70] flex flex-col" style={{ ...FONT, background: "linear-gradient(180deg,#DDEBFF 0%,#EFE6FF 55%,#FFE7F1 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.35]" style={{ backgroundImage: "radial-gradient(rgba(60,80,160,.18) 1.6px, transparent 1.6px)", backgroundSize: "26px 26px" }} aria-hidden />
      <header className="relative z-10 flex items-center gap-2 bg-white/80 px-2 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] shadow-[0_1px_0_rgba(0,0,0,.05)] backdrop-blur-xl">
        <button onClick={() => (history.length > 1 ? router.back() : router.push("/chat"))} className="grid h-11 w-11 place-items-center rounded-full active:bg-soft" aria-label="Back"><ArrowLeft className="h-6 w-6" /></button>
        <Avatar avatar={av} size={42} online={peer ? isOnline(peer.last_seen) : undefined} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 truncate text-[17px] font-extrabold"><span className="truncate">{peer?.username ?? "Chat"}</span>{peer?.verified && <Tick size={16} />}</p>
          <p className={cn("truncate text-[12.5px] font-bold", peer && isOnline(peer.last_seen) ? "text-[#1D9BF0]" : "text-ink2")}>{peer ? (isOnline(peer.last_seen) ? "online" : peer.last_seen ? `last seen ${timeAgo(Date.parse(peer.last_seen))}` : "last seen recently") : " "}</p>
        </div>
        {peer && <button onClick={() => setMenu(true)} aria-label="Chat options: block, report, unfriend, delete chat" aria-haspopup="dialog" className="grid h-11 w-11 shrink-0 place-items-center rounded-full active:bg-soft"><MoreVertical className="h-6 w-6" /></button>}
      </header>
      <PlayerSheet player={menu && peer ? { id: other, name: peer.username, sub: peer.uid_num ? `#${String(peer.uid_num).padStart(7, "0")}` : undefined, avatar: av, verified: peer.verified } : null} onClose={() => setMenu(false)} h={handlers} />

      <div ref={box} onScroll={onScroll} className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 pt-3">
        {loaded && peer === null && <p className="mx-auto mt-10 max-w-xs rounded-2xl bg-white/80 p-4 text-center text-[14.5px] font-bold text-ink2">You can only chat with friends. Add this player from the Friends page first.</p>}
        {loaded && peer && msgs.length === 0 && <div className="mx-auto mt-10 max-w-[260px] rounded-3xl bg-white/80 p-5 text-center"><span className="emoji text-[44px]">👋</span><p className="mt-1 text-[16px] font-extrabold">Say hi to {peer.username}</p><p className="text-[13.5px] text-ink2">Your messages show up here.</p></div>}
        {items.map((it) => it.kind === "day" ? (
          <div key={it.key} className="my-3 flex justify-center"><span className="rounded-full bg-black/25 px-3 py-1 text-[12px] font-extrabold text-white backdrop-blur">{it.label}</span></div>
        ) : (() => {
          const m = it.m, mine = m.from_id === me;
          return (
            <div key={it.key} className={cn("flex", mine ? "justify-end" : "justify-start", it.first ? "mt-2" : "mt-[3px]")}>
              <div className={cn("relative max-w-[82%] whitespace-pre-wrap break-words px-3.5 pb-[7px] pt-2 text-[16px] leading-[1.35] shadow-[0_1px_2px_rgba(30,40,90,.12)] md:max-w-[70%]",
                mine ? "bg-gradient-to-br from-[#2DD4BF] to-[#3B82F6] text-white" : "bg-white text-ink",
                mine ? cn("rounded-[20px]", it.last && "rounded-br-[6px]") : cn("rounded-[20px]", it.last && "rounded-bl-[6px]"), m.failed && "opacity-60")}>
                <span>{m.body}</span>
                <span className={cn("float-right ml-3 mt-[7px] flex translate-y-[3px] items-center gap-0.5 text-[11px] font-bold leading-none", mine ? "text-white/80" : "text-ink2")}>
                  {hhmm(m.created_at)}
                  {mine && (m.failed ? <span title="Not sent">!</span> : m.sending ? <Check className="h-3.5 w-3.5 opacity-60" /> : m.read_at ? <CheckCheck className="h-4 w-4 text-white" /> : <Check className="h-3.5 w-3.5" />)}
                </span>
              </div>
            </div>
          );
        })())}
      </div>

      {emoji && <div className="relative z-10 flex gap-1 overflow-x-auto bg-white/85 px-3 py-2 backdrop-blur">{QUICK.map((e) => <button key={e} onClick={() => { setText((t) => t + e); input.current?.focus(); }} className="emoji grid h-11 w-11 shrink-0 place-items-center rounded-full text-[26px] active:scale-90 active:bg-soft" aria-label={`Add ${e}`}>{e}</button>)}</div>}
      <form className="relative z-10 flex items-end gap-2 bg-white/85 px-2.5 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur-xl" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <button type="button" onClick={() => setEmoji((v) => !v)} aria-pressed={emoji} aria-label="Emoji" className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", emoji ? "bg-[#DBEAFE] text-[#2563EB]" : "text-ink2 active:bg-soft")}><Smile className="h-6 w-6" /></button>
        <textarea ref={input} rows={1} value={text} onChange={(e) => { setText(e.target.value.slice(0, 1000)); grow(e.target); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(hover: hover)").matches) { e.preventDefault(); void send(); } }}
          placeholder="Message" aria-label="Message" enterKeyHint="send" className="max-h-[120px] min-h-[44px] flex-1 resize-none rounded-[22px] bg-soft px-4 py-[11px] text-[16px] font-semibold leading-snug outline-none focus:ring-2 focus:ring-[#93C5FD]" />
        <button type="submit" disabled={!text.trim() || !me} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2DD4BF] to-[#3B82F6] text-white shadow-card transition active:scale-90 disabled:opacity-40"><SendHorizontal className="h-5 w-5" /></button>
      </form>
    </div>
  );
}
