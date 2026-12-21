"use client";
import { useState } from "react";
import { ChevronDown, ChevronRight, Send } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { PageHeading } from "@/components/layout/AppShell";
import { Mascot } from "@/components/cards/Logo";
import { DevMonogram } from "@/components/cards/DevMonogram";
import { DEVELOPER } from "@/config/developer";
import { Button } from "@/components/buttons/Button";
import { Field, inputCls } from "@/components/cards/ui";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

// PAGE 17 — About & support
const FAQ = [
  ["How do I play with friends?", "Create a room, share the 6-character code or invite link, and press Start once everyone is ready. You can also play pass-and-play on a single phone from any game page."],
  ["Does POKIPLAY record my voice or camera?", "No. Microphone and camera are only used while a round is open, are processed on your device, and are never uploaded. Every game that uses them has a manual alternative."],
  ["Why can't I hear sounds?", "Check your phone isn't on silent, raise the volume, and make sure Sound effects is on in Settings → Sound."],
  ["How are points calculated?", "Each game scores differently — the How to play section on every game page explains it. Your points feed the leaderboards."],
  ["A player disconnected. What happens?", "If the host leaves, the next online player becomes host automatically. Disconnected players are removed when the host starts the next game."],
];

export default function About() {
  const [open, setOpen] = useState<number | null>(0);
  const [msg, setMsg] = useState({ email: "", text: "" });
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <PageHeading title="About & support" back />
      <section className="grid place-items-center rounded-[32px] bg-soft p-8 text-center">
        <Mascot mood="blush" size={170} className="drop-shadow-[0_14px_18px_rgba(15,168,152,.3)]" />
        <h2 className="mt-4 text-[28px] font-extrabold">POKIPLAY</h2>
        <p className="text-[13px] font-extrabold tracking-[0.25em] text-ink2">PLAY. LAUGH. REPEAT.</p>
        <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-ink2">A place where friends come together, play creative mini-games, compete in challenges and make memorable moments. 17 games, one room code, zero setup.</p>
      </section>

      <section aria-labelledby="faq"><h2 id="faq" className="mb-3 text-[26px] font-extrabold">Frequently asked questions</h2>
        <ul className="space-y-2">{FAQ.map(([q, a], i) => (
          <li key={q} className="overflow-hidden rounded-[20px] bg-soft">
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left font-extrabold">{q}<ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform", open === i && "rotate-180")} /></button>
            <AnimatePresence initial={false}>{open === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4 pb-4 text-[15px] leading-relaxed text-ink2">{a}</motion.p>}</AnimatePresence>
          </li>))}</ul>
      </section>

      <section id="contact" className="scroll-mt-24" aria-labelledby="contact-h"><h2 id="contact-h" className="mb-3 text-[26px] font-extrabold">Contact support</h2>
        <form className="space-y-3 rounded-card bg-soft p-5" onSubmit={(e) => { e.preventDefault(); const mail = `mailto:support@pokiplay.app?subject=${encodeURIComponent("POKIPLAY support")}&body=${encodeURIComponent(msg.text + "\n\nFrom: " + msg.email)}`; window.location.href = mail; toast("Opening your email app…", "✉️"); }}>
          <Field label="Your email"><input required type="email" className={`${inputCls} bg-white`} value={msg.email} onChange={(e) => setMsg({ ...msg, email: e.target.value })} /></Field>
          <Field label="How can we help?"><textarea required className={cn(inputCls, "h-28 resize-none bg-white py-3")} value={msg.text} onChange={(e) => setMsg({ ...msg, text: e.target.value })} /></Field>
          <Button type="submit" icon={<Send className="h-4 w-4" />}>Send message</Button>
        </form>
      </section>

      <section aria-labelledby="dev"><h2 id="dev" className="mb-3 text-[26px] font-extrabold">About the developer</h2>
        <Link href="/settings/developer" className="flex items-center gap-4 rounded-card bg-soft p-5 transition hover:-translate-y-0.5 active:scale-[0.99]">
          <DevMonogram size={64} className="shrink-0" />
          <div className="min-w-0 flex-1"><p className="text-[19px] font-extrabold">{DEVELOPER.name}</p><p className="text-[14.5px] font-semibold text-ink2">{DEVELOPER.role}</p><p className="mt-1 text-[14px] leading-snug text-ink2">{DEVELOPER.blurb}</p></div>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink2" aria-hidden />
        </Link>
      </section>

      <section id="privacy" className="scroll-mt-24"><h2 className="mb-3 text-[26px] font-extrabold">Privacy policy</h2>
        <div className="space-y-3 rounded-card bg-soft p-5 text-[15px] leading-relaxed text-ink2">
          <p><b className="text-ink">What we collect.</b> Your username, email and game statistics so your account and leaderboards work.</p>
          <p><b className="text-ink">Camera & microphone.</b> Used only inside a game round after you tap Allow. Audio and video are processed on your device and are not stored or sent to our servers.</p>
          <p><b className="text-ink">Your choices.</b> Control profile visibility, online status and notifications in Settings. You can request deletion of your account at any time.</p>
          <p className="text-[13px]">Starter text — have it reviewed by a lawyer before launch.</p>
        </div></section>

      <section id="terms" className="scroll-mt-24"><h2 className="mb-3 text-[26px] font-extrabold">Terms of service</h2>
        <div className="space-y-3 rounded-card bg-soft p-5 text-[15px] leading-relaxed text-ink2">
          <p><b className="text-ink">Be kind.</b> No harassment, hate or cheating. Dares must be safe and consensual.</p>
          <p><b className="text-ink">Age.</b> POKIPLAY is for people 13 and older. Younger players need a parent or guardian.</p>
          <p><b className="text-ink">Accounts.</b> You're responsible for activity on your account. We may suspend accounts that break these rules.</p>
          <p className="text-[13px]">Starter text — have it reviewed by a lawyer before launch.</p>
        </div></section>
    </div>
  );
}
