"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Play, Send } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { DevMonogram } from "@/components/cards/DevMonogram";
import { buttonClasses } from "@/components/buttons/Button";
import { DEVELOPER as D } from "@/config/developer";

// About the developer — personal story behind POKIPLAY (text lives in src/config/developer.ts)
export default function DeveloperPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeading title="About the developer" back />

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[32px] bg-soft p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <DevMonogram size={84} className="shrink-0 drop-shadow-[0_12px_16px_rgba(15,168,152,.3)]" />
          <div className="min-w-0">
            <h2 className="text-[28px] font-extrabold leading-tight">{D.name}</h2>
            <p className="text-[15px] font-semibold text-ink2">{D.role}</p>
          </div>
        </div>
        <p className="mt-5 text-[19px] font-extrabold leading-snug">“{D.tagline}”</p>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink2">{D.intro}</p>
      </motion.section>

      <section aria-labelledby="story">
        <h2 id="story" className="mb-4 text-[26px] font-extrabold">How POKIPLAY started</h2>
        <ol className="relative space-y-4 border-l-2 border-line pl-6">
          {D.timeline.map((t, i) => (
            <motion.li key={t.title} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.05 }} className="relative rounded-[22px] bg-soft p-5">
              <span className="absolute -left-[33px] top-6 h-4 w-4 rounded-full border-[3px] border-white bg-[#17D4C0] shadow-card" aria-hidden />
              <p className="text-[12.5px] font-extrabold uppercase tracking-wide text-ink2">{t.date}</p>
              <h3 className="mt-0.5 text-[19px] font-extrabold">{t.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink2">{t.text}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="thanks" className="rounded-[28px] bg-brand-tint p-6 text-center">
        <span className="emoji text-[44px]" aria-hidden>{D.thanks.emoji}</span>
        <h2 id="thanks" className="mt-1 text-[22px] font-extrabold">Special thanks to {D.thanks.name}</h2>
        <p className="mx-auto mt-2 max-w-md text-[15.5px] leading-relaxed">{D.thanks.text}</p>
      </section>

      <section className="rounded-[28px] bg-soft p-6">
        <p className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wide text-ink2"><Heart className="h-4 w-4" aria-hidden />Gratitude</p>
        <p className="mt-2 text-[16px] leading-relaxed">{D.gratitude}</p>
      </section>

      <section aria-labelledby="built">
        <h2 id="built" className="mb-3 text-[22px] font-extrabold">Built with</h2>
        <ul className="flex flex-wrap gap-2">{D.built.map((b) => <li key={b} className="rounded-full bg-soft px-4 py-2 text-[14px] font-bold">{b}</li>)}</ul>
      </section>

      <div className="flex flex-wrap gap-3 pb-4">
        <Link href="/games" className={buttonClasses("primary", "lg")}><Play className="h-5 w-5" aria-hidden />Play a game</Link>
        <Link href="/about#contact" className={buttonClasses("soft", "lg")}><Send className="h-5 w-5" aria-hidden />Send feedback</Link>
        {D.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={buttonClasses("soft", "lg")}>{l.label}</a>)}
      </div>
    </div>
  );
}
