"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BadgeCheck, ClipboardList, Gamepad2, Inbox, LayoutGrid, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, SlidersHorizontal, Users, X, ExternalLink, Trophy } from "lucide-react";
import { LogoMark } from "@/components/cards/Logo";
import { Button } from "@/components/buttons/Button";
import { Field, inputCls } from "@/components/cards/ui";
import { adminSignInSupabase, adminSignOut, hasPasscode, isAdminSession, setPasscode, usesSupabase, verifyPasscode } from "@/lib/admin-auth";
import { logAudit, useUsers } from "@/lib/moderation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/leaderboard", label: "Leaderboard", Icon: Trophy },
  { href: "/admin/identity", label: "Identity", Icon: BadgeCheck },
  { href: "/admin/content", label: "Game content", Icon: SlidersHorizontal },
  { href: "/admin/games", label: "Games", Icon: Gamepad2 },
  { href: "/admin/sections", label: "Game sections", Icon: LayoutGrid },
  { href: "/admin/badges", label: "Badges", Icon: Award },
  { href: "/admin/inbox", label: "Inbox", Icon: Inbox },
  { href: "/admin/audit", label: "Audit log", Icon: ClipboardList },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

function Gate({ onDone }: { onDone: () => void }) {
  const sb = usesSupabase();
  const first = typeof window !== "undefined" && !sb && !hasPasscode();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      if (sb) { const r = await adminSignInSupabase(email, pw); if (!r.ok) return setErr(r.error || "Sign-in failed"); }
      else if (first) {
        if (pw.length < 6) return setErr("Use at least 6 characters.");
        if (pw !== pw2) return setErr("The two passcodes don't match.");
        await setPasscode(pw); logAudit("Created admin passcode", "admin");
      } else if (!(await verifyPasscode(pw))) return setErr("Wrong passcode.");
      onDone();
    } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-dvh place-items-center bg-soft px-4">
      <form onSubmit={submit} className="w-full max-w-[420px] rounded-[32px] border border-line bg-white p-7 shadow-lift">
        <div className="flex items-center gap-3"><LogoMark size={44} /><div><p className="font-display text-[20px] font-extrabold leading-tight">POKIPLAY Admin</p><p className="text-[13px] text-ink2">Control panel</p></div></div>
        <h1 className="mt-6 text-[22px] font-extrabold">{first ? "Create your admin passcode" : "Sign in"}</h1>
        <p className="mt-1 text-[14px] text-ink2">{first ? "First visit: choose a passcode. It's stored hashed in this browser (demo mode)." : sb ? "Use an account whose profile role is admin." : "Enter your admin passcode."}</p>
        <div className="mt-5 space-y-4">
          {sb && <Field label="Email"><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></Field>}
          <Field label={sb ? "Password" : "Passcode"}><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={first ? "new-password" : "current-password"} autoFocus /></Field>
          {first && <Field label="Repeat passcode"><input className={inputCls} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>}
          {err && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">{err}</p>}
          <Button type="submit" size="lg" full loading={busy}>{first ? "Create & enter" : "Sign in"}</Button>
        </div>
        {!sb && <p className="mt-5 rounded-2xl bg-orange-tint px-4 py-3 text-[12.5px] leading-relaxed text-[#8a4a0b]"><b>Demo-mode gate.</b> This passcode only protects the panel in this browser — it is not real security. Connect Supabase (see README) before going public.</p>}
        <Link href="/home" className="mt-4 block text-center text-[14px] font-bold text-ink2 hover:text-ink">← Back to the app</Link>
      </form>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [state, setState] = useState<"loading" | "gate" | "in">("loading");
  const [menu, setMenu] = useState(false);
  const users = useUsers();
  const pending = users.filter((u) => u.identity.status === "pending").length;
  useEffect(() => { setState(isAdminSession() ? "in" : "gate"); }, []);
  useEffect(() => setMenu(false), [path]);

  if (state === "loading") return <div className="grid min-h-dvh place-items-center bg-soft text-ink2">Loading…</div>;
  if (state === "gate") return <Gate onDone={() => setState("in")} />;

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {NAV.map(({ href, label, Icon }) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("flex h-12 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-bold transition", on ? "bg-ink text-white shadow-card" : "text-ink2 hover:bg-surface hover:text-ink")}>
            <Icon className="h-5 w-5" aria-hidden />{label}
            {href === "/admin/identity" && pending > 0 && <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[12px] font-extrabold text-ink">{pending}</span>}
          </Link>
        );
      })}
    </nav>
  );
  const foot = (
    <div className="space-y-1">
      <Link href="/home" className="flex h-11 items-center gap-3 rounded-2xl px-3.5 text-[14px] font-bold text-ink2 hover:bg-surface"><ExternalLink className="h-4 w-4" aria-hidden />Open the app</Link>
      <button onClick={() => { adminSignOut(); setState("gate"); }} className="flex h-11 w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] font-bold text-ink2 hover:bg-surface"><LogOut className="h-4 w-4" aria-hidden />Sign out</button>
    </div>
  );
  return (
    <div className="min-h-dvh bg-soft lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col justify-between border-r border-line bg-white p-4 lg:flex">
        <div><div className="mb-6 flex items-center gap-3 px-2 pt-1"><LogoMark size={40} /><div><p className="font-display text-[18px] font-extrabold leading-tight">POKIPLAY</p><p className="flex items-center gap-1 text-[12px] font-bold text-ink2"><ShieldCheck className="h-3.5 w-3.5" aria-hidden />Admin</p></div></div>{nav}</div>
        {foot}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2"><LogoMark size={30} /><span className="font-display text-[16px] font-extrabold">Admin</span></div>
          <button aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface">{menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </header>
        {menu && <div className="fixed inset-x-0 top-14 z-30 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-line bg-white p-3 shadow-lift lg:hidden">{nav}<div className="mt-2 border-t border-line pt-2">{foot}</div></div>}
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
