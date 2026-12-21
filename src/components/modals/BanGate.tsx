"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LifeBuoy, LogOut, ShieldAlert } from "lucide-react";
import { useBan } from "@/lib/ban";
import { useApp } from "@/lib/store";
import { supabase } from "@/lib/supabase";

const full = (t: number) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
const left = (until: number) => {
  const ms = until - Date.now(), d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.max(1, Math.floor((ms % 3600000) / 60000));
  return d > 0 ? `${d} day${d > 1 ? "s" : ""}${h ? ` ${h} h` : ""} left` : h > 0 ? `${h} h ${m} min left` : `${m} min left`;
};

/**
 * Full-screen suspension notice. It covers the whole app, can't be dismissed, and only offers
 * "Appeal" and "Log out". Not shown on /admin so an admin can never lock themselves out.
 */
export function BanGate() {
  const ban = useBan();
  const { logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const blocked = !!ban && !pathname.startsWith("/admin");
  const first = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!blocked) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    first.current?.focus();
    return () => { document.body.style.overflow = prev; };
  }, [blocked]);

  if (!blocked || !ban) return null;
  const permanent = ban.until === null;
  const rows: [string, string][] = [
    ["Reason", ban.reason],
    ["Date issued", full(ban.at)],
    ["Duration", permanent ? "Permanent" : `${Math.max(1, Math.round((ban.until! - ban.at) / 86400000))} day(s)`],
    ["Ends", permanent ? "This suspension does not expire" : `${full(ban.until!)} · ${left(ban.until!)}`],
    ["Case ID", ban.caseId],
    ["Issued by", ban.by === "admin" ? "POKIPLAY Moderation" : ban.by],
  ];
  const mail = `mailto:support@pokiplay.app?subject=${encodeURIComponent(`Ban appeal ${ban.caseId}`)}&body=${encodeURIComponent(`Hi POKIPLAY team,\n\nI'd like to appeal case ${ban.caseId}.\n\nMy side of the story:\n`)}`;
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const els = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a[href],button"));
    if (!els.length) return;
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); els[els.length - 1].focus(); } else if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); }
  };

  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="ban-title" aria-describedby="ban-desc" onKeyDown={trap} className="fixed inset-0 z-[9999] overflow-y-auto bg-white safe-bottom">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-coral-tint"><ShieldAlert className="h-10 w-10 text-[#D6343C]" aria-hidden /></div>
        <h1 id="ban-title" className="mt-5 text-center text-[28px] font-extrabold leading-tight">Your account is suspended</h1>
        <p id="ban-desc" className="mt-2 text-center text-[15px] text-ink2">You can't use POKIPLAY while this suspension is active. Here are the details of the decision.</p>
        <dl className="mt-6 divide-y divide-line overflow-hidden rounded-[24px] bg-soft">
          {rows.map(([k, v]) => <div key={k} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"><dt className="text-[13px] font-extrabold uppercase tracking-wide text-ink2">{k}</dt><dd className="break-words text-[15px] font-bold sm:text-right">{v}</dd></div>)}
        </dl>
        <a ref={first} href={mail} className="mt-6 inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-extrabold text-white transition active:scale-95"><LifeBuoy className="h-5 w-5" aria-hidden />Appeal this decision</a>
        <button onClick={async () => { logout(); if (supabase) await supabase.auth.signOut(); router.replace("/auth/login"); }} className="mt-3 inline-flex h-14 items-center justify-center gap-2 rounded-full bg-surface px-6 text-[16px] font-extrabold transition active:scale-95"><LogOut className="h-5 w-5" aria-hidden />Log out</button>
        <p className="mt-6 text-center text-[12.5px] text-ink2">POKIPLAY · Please keep the community friendly.</p>
      </div>
    </div>
  );
}
