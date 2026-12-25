"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Bell, Gamepad2, Home, Trophy, UserRound, Users, MessageCircle } from "lucide-react";
import { useApp } from "@/lib/store";
import { useUnreadChats } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
import { Logo } from "@/components/cards/Logo";
import { Avatar } from "@/components/cards/Avatar";
import { Skeleton } from "@/components/cards/ui";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sound";

const MOBILE = [
  { href: "/home", label: "Home", Icon: Home },
  { href: "/games", label: "Games", Icon: Gamepad2 },
  { href: "/leaderboard", label: "Ranks", Icon: Trophy },
  { href: "/friends", label: "Friends", Icon: Users },
  { href: "/profile", label: "Profile", Icon: UserRound },
];
const DESKTOP = [
  { href: "/home", label: "Home", Icon: Home },
  { href: "/games", label: "Games", Icon: Gamepad2 },
  { href: "/friends", label: "Friends", Icon: Users },
  { href: "/leaderboard", label: "Leaderboard", Icon: Trophy },
  { href: "/profile", label: "Profile", Icon: UserRound },
];

const isActive = (p: string, href: string) => p === href || p.startsWith(href + "/") || (href === "/games" && p.startsWith("/room"));

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, user, notifs } = useApp();
  const path = usePathname();
  const router = useRouter();
  const unread = notifs.filter((n) => !n.read).length;
  const unreadChats = useUnreadChats();
  const chatOn = !!supabase && !!user && user.email !== "guest@pokiplay.app";

  useEffect(() => { if (ready && !user) router.replace("/auth/login"); }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-5 pt-6" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-10 w-40" /><Skeleton className="h-14 w-3/4" /><Skeleton className="h-64 w-full rounded-[28px]" /><Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 px-4 pt-3 safe-top md:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link href="/home" aria-label="POKIPLAY home"><Logo size={38} /></Link>

          <nav aria-label="Primary" className="glass hidden items-center gap-1 rounded-full p-1.5 md:flex">
            {DESKTOP.map(({ href, label, Icon }) => {
              const a = isActive(path, href);
              return (
                <Link key={href} href={href} aria-current={a ? "page" : undefined} className={cn("relative flex h-10 items-center gap-2 rounded-full px-4 text-[14.5px] font-bold transition-colors", a ? "text-ink" : "text-ink2 hover:text-ink")}>
                  {a && <motion.span layoutId="desk-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
                  <Icon className="relative h-[18px] w-[18px]" aria-hidden /><span className="relative">{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {chatOn && <Link href="/chat" aria-label={`Chats${unreadChats ? `, ${unreadChats} unread` : ""}`} className="glass relative grid h-11 w-11 place-items-center rounded-full transition active:scale-90"><MessageCircle className="h-[20px] w-[20px]" aria-hidden />{unreadChats > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#3B82F6] px-1 text-[11px] font-extrabold text-white ring-2 ring-white">{unreadChats > 99 ? "99+" : unreadChats}</span>}</Link>}
            <Link href="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="glass relative grid h-11 w-11 place-items-center rounded-full transition active:scale-90">
              <Bell className="h-[20px] w-[20px]" aria-hidden />
              {unread > 0 && <span key={unread} className="badge-pop absolute -right-0.5 -top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-coral px-1 text-[11px] font-extrabold text-white ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
            </Link>
            <Link href="/profile" aria-label="Your profile" className="transition active:scale-90"><Avatar avatar={user.avatar} size={44} ring /></Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-36 pt-5 md:px-8 md:pb-16">{children}</main>

      {/* floating glass tab bar (iPhone style) */}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-5 pb-[max(14px,env(safe-area-inset-bottom))] md:hidden">
        <div className="glass flex w-full max-w-[420px] items-center justify-between rounded-full p-1.5">
          {MOBILE.map(({ href, label, Icon }) => {
            const a = isActive(path, href);
            return (
              <Link key={href} href={href} onClick={() => sfx.tap()} aria-current={a ? "page" : undefined} className="relative flex h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full">
                {a && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-white shadow-[0_4px_14px_rgba(23,25,29,.12)] ring-1 ring-line/60" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <motion.span className="relative" animate={{ scale: a ? 1.08 : 1, y: a ? -1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>
                  <Icon className={cn("h-[23px] w-[23px]", a ? "text-[#0FA898]" : "text-ink2")} strokeWidth={a ? 2.5 : 2} fill={a ? "rgba(23,212,192,.28)" : "none"} aria-hidden />
                </motion.span>
                <span className={cn("relative text-[11px] font-bold leading-none", a ? "text-[#0A7F73]" : "text-ink2")}>{label}</span>
                {a && <span className="absolute bottom-[5px] h-[3px] w-5 rounded-full bg-accent" aria-hidden />}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeading({ title, sub, back, right }: { title: string; sub?: string; back?: boolean; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="mb-6 flex items-start justify-between gap-3">
      <div>
        {back && <button onClick={() => router.back()} className="mb-2 inline-flex items-center gap-1 text-[14px] font-bold text-ink2 hover:text-ink">← Back</button>}
        {title && <h1 className="text-[32px] font-extrabold leading-[1.1] md:text-[42px]">{title}</h1>}
        {sub && <p className="mt-1.5 text-[15px] text-ink2 md:text-[16px]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
