"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, CheckCheck, Gamepad2, Info, Trophy, UserPlus, Users } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Button } from "@/components/buttons/Button";
import { Chip, EmptyState } from "@/components/cards/ui";
import { useApp } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";
import type { NotifKind } from "@/types";

// PAGE 13 — Notifications
const KINDS: { id: NotifKind | "all"; label: string; Icon: typeof BellRing; tint: string }[] = [
  { id: "all", label: "All", Icon: BellRing, tint: "#F1F3F6" },
  { id: "friend", label: "Friend requests", Icon: UserPlus, tint: "#FFE6E8" },
  { id: "room", label: "Room invitations", Icon: Users, tint: "#E4EEFF" },
  { id: "game", label: "Game activity", Icon: Gamepad2, tint: "#FFEEDB" },
  { id: "achievement", label: "Achievements", Icon: Trophy, tint: "#D9FAF6" },
  { id: "system", label: "System", Icon: Info, tint: "#EEE8FF" },
];

export default function Notifications() {
  const { notifs, markRead, markAllRead, settings } = useApp();
  const router = useRouter();
  const [f, setF] = useState<NotifKind | "all">("all");
  const enabled = (k: NotifKind) => (k === "friend" ? settings.notif.friends : k === "room" ? settings.notif.rooms : k === "game" ? settings.notif.games : k === "achievement" ? settings.notif.achievements : settings.notif.system);
  const list = notifs.filter((n) => enabled(n.kind) && (f === "all" || n.kind === f));
  const unread = notifs.filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="Notifications" sub={unread ? `${unread} unread` : "You're all caught up"} right={unread ? <Button size="sm" variant="soft" icon={<CheckCheck className="h-4 w-4" />} onClick={markAllRead}>Mark all read</Button> : undefined} />
      <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">{KINDS.map((k) => <Chip key={k.id} active={f === k.id} onClick={() => setF(k.id)}>{k.label}</Chip>)}</div>
      {list.length === 0 ? <EmptyState emoji="🔕" title="Nothing here" body="New activity in this category will show up here." /> : (
        <ul className="space-y-2.5">
          <AnimatePresence initial={false}>
            {list.map((n) => { const K = KINDS.find((k) => k.id === n.kind)!; return (
              <motion.li key={n.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div role="button" tabIndex={0} onClick={() => markRead(n.id)} onKeyDown={(e) => e.key === "Enter" && markRead(n.id)} className={cn("flex w-full gap-3 rounded-[22px] p-3.5 text-left transition active:scale-[0.99]", n.read ? "bg-soft" : "bg-white shadow-card ring-1 ring-ink/10")}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: K.tint }}><K.Icon className="h-5 w-5" aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2"><span className={cn("text-[15.5px] leading-snug", n.read ? "font-bold" : "font-extrabold")}>{n.title}</span>{!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-coral" aria-label="Unread" />}</span>
                    <span className="mt-0.5 block text-[13.5px] text-ink2">{n.body}</span>
                    <span className="mt-2 flex items-center justify-between"><span className="text-[12px] font-semibold text-ink2">{timeAgo(n.at)}</span>
                      {n.action?.href && <button onClick={(e) => { e.stopPropagation(); markRead(n.id); router.push(n.action!.href!); }} className="rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-extrabold text-white active:scale-95">{n.action.label}</button>}
                    </span>
                  </span>
                </div>
              </motion.li>); })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
