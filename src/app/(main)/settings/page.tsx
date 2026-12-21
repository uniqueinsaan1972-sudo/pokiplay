"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronRight, LogOut } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Avatar } from "@/components/cards/Avatar";
import { Button } from "@/components/buttons/Button";
import { SETTINGS_ITEMS } from "@/features/settings/items";
import { useEquippedBadge, useEquippedFrame } from "@/lib/progress";
import { useApp } from "@/lib/store";

// PAGE 16 — Settings hub: tap a row to open just that section
export default function Settings() {
  const { user, logout } = useApp();
  const router = useRouter();
  const badge = useEquippedBadge();
  const frame = useEquippedFrame();
  if (!user) return null;
  const main = SETTINGS_ITEMS.slice(0, 9), last = SETTINGS_ITEMS.slice(9);
  const Row = ({ item, i }: { item: (typeof SETTINGS_ITEMS)[number]; i: number }) => (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}>
      <Link href={`/settings/${item.slug}`} className="flex items-center gap-3.5 px-4 py-3.5 transition active:bg-black/5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px]" style={{ background: item.tint }}><item.Icon className="h-5 w-5" aria-hidden /></span>
        <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-extrabold">{item.label}</span><span className="block truncate text-[13px] text-ink2">{item.sub}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0 text-ink2" aria-hidden />
      </Link>
    </motion.li>
  );
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeading title="Settings" back />
      <Link href="/profile" className="mb-6 flex items-center gap-4 rounded-[28px] bg-soft p-4 transition active:scale-[0.99]">
        <Avatar avatar={user.avatar} size={64} frame={frame} badge={badge} ring />
        <div className="min-w-0 flex-1"><p className="truncate text-[20px] font-extrabold">{user.username}</p><p className="truncate text-[13.5px] text-ink2">{user.email}</p></div>
        <ChevronRight className="h-5 w-5 text-ink2" aria-hidden />
      </Link>
      <ul className="mb-6 divide-y divide-line overflow-hidden rounded-[24px] bg-soft">{main.map((it, i) => <Row key={it.slug} item={it} i={i} />)}</ul>
      <ul className="mb-6 divide-y divide-line overflow-hidden rounded-[24px] bg-soft">{last.map((it, i) => <Row key={it.slug} item={it} i={i + main.length} />)}</ul>
      <Button variant="danger" size="lg" full icon={<LogOut className="h-5 w-5" />} onClick={() => { logout(); router.replace("/auth/login"); }}>Log out</Button>
      <p className="mt-6 text-center text-[12.5px] text-ink2">POKIPLAY · Play. Laugh. Repeat.</p>
    </div>
  );
}
