"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ban, ChevronLeft, Flag, MessageCircle, Trash2, UserMinus } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { Tick } from "@/components/cards/Tick";
import { REPORT_REASONS } from "@/lib/safety";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AvatarSpec } from "@/types";

export type SheetPlayer = { id: string; name: string; sub?: string; avatar: AvatarSpec; verified?: boolean };
export type PlayerHandlers = {
  chat?: () => void;
  unfriend?: () => Promise<boolean>;
  block?: () => Promise<boolean>;
  deleteChat?: () => Promise<boolean>;
  report?: (reason: string, details: string) => Promise<boolean>;
};
type Step = { k: "menu" } | { k: "confirm"; a: "unfriend" | "block" | "deleteChat" } | { k: "report" };

const COPY = {
  unfriend: { title: (n: string) => `Unfriend ${n}?`, body: "You'll stop being friends. You can add each other again later.", cta: "Unfriend", ok: "removed from your friends", emoji: "👋" },
  block: { title: (n: string) => `Block ${n}?`, body: "They won't be able to message you or send friend requests, and you'll be removed from each other's friends. You can unblock them in Settings → Privacy.", cta: "Block", ok: "blocked", emoji: "🚫" },
  deleteChat: { title: () => "Delete this chat?", body: "Messages are removed for you only. The other person keeps their copy.", cta: "Delete chat", ok: "chat deleted", emoji: "🗑️" },
} as const;

/** Bottom sheet with player actions: chat, delete chat, unfriend, block, report (destructive ones ask to confirm). */
export function PlayerSheet({ player, onClose, h }: { player: SheetPlayer | null; onClose: () => void; h: PlayerHandlers }) {
  const [step, setStep] = useState<Step>({ k: "menu" });
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => { setStep({ k: "menu" }); setBusy(false); setReason(REPORT_REASONS[0]); setDetails(""); }, [player?.id]);
  useEffect(() => {
    if (!player) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    const t = window.setTimeout(() => first.current?.focus(), 60);
    return () => { window.removeEventListener("keydown", key); window.clearTimeout(t); };
  }, [player, onClose]);

  const run = async (a: "unfriend" | "block" | "deleteChat") => {
    const fn = h[a]; if (!fn || !player) return;
    setBusy(true); const ok = await fn(); setBusy(false);
    if (ok) { toast(a === "deleteChat" ? "Chat deleted" : `${player.name} ${COPY[a].ok}`, COPY[a].emoji); onClose(); }
  };
  const sendReport = async () => {
    if (!h.report) return;
    setBusy(true); const ok = await h.report(reason, details); setBusy(false);
    if (ok) { toast("Report sent. Thanks for keeping POKIPLAY safe.", "🛡️"); onClose(); }
  };

  const Item = ({ icon, label, sub, tone, onClick, refEl }: { icon: React.ReactNode; label: string; sub?: string; tone?: "danger" | "warn"; onClick: () => void; refEl?: boolean }) => (
    <button ref={refEl ? first : undefined} onClick={onClick} className="flex w-full items-center gap-3.5 rounded-[18px] px-3 py-3 text-left transition active:scale-[0.98] active:bg-soft">
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", tone === "danger" ? "bg-coral-tint text-[#D6343C]" : tone === "warn" ? "bg-[#FFF1DB] text-[#B25E00]" : "bg-brand-tint text-ink")}>{icon}</span>
      <span className="min-w-0 flex-1"><span className={cn("block text-[16.5px] font-extrabold", tone === "danger" && "text-[#D6343C]")}>{label}</span>{sub && <span className="block text-[13px] text-ink2">{sub}</span>}</span>
    </button>
  );

  return (
    <AnimatePresence>
      {player && (
        <motion.div key="sheet" className="fixed inset-0 z-[90] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <button aria-label="Close" className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} tabIndex={-1} />
          <motion.div role="dialog" aria-modal="true" aria-label={`Options for ${player.name}`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="relative w-full max-w-md rounded-t-[30px] bg-white px-4 pb-[max(18px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-20px_60px_-20px_rgba(0,0,0,.4)]"
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 600) onClose(); }}>
            <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-line" aria-hidden />
            <div className="mb-2 flex items-center gap-3 px-1">
              {step.k !== "menu" && <button onClick={() => setStep({ k: "menu" })} aria-label="Back" className="-ml-1 grid h-10 w-10 place-items-center rounded-full active:bg-soft"><ChevronLeft className="h-6 w-6" /></button>}
              <Avatar avatar={player.avatar} size={48} />
              <div className="min-w-0 flex-1"><p className="flex items-center gap-1 truncate text-[18px] font-extrabold"><span className="truncate">{player.name}</span>{player.verified && <Tick size={16} />}</p>{player.sub && <p className="font-mono text-[12.5px] font-bold text-ink2">{player.sub}</p>}</div>
            </div>

            {step.k === "menu" && (
              <div className="space-y-0.5 border-t border-line pt-2">
                {h.chat && <Item refEl icon={<MessageCircle className="h-5 w-5" />} label="Chat" onClick={() => { onClose(); h.chat!(); }} />}
                {h.deleteChat && <Item icon={<Trash2 className="h-5 w-5" />} label="Delete chat" sub="Only for you" onClick={() => setStep({ k: "confirm", a: "deleteChat" })} />}
                {h.unfriend && <Item icon={<UserMinus className="h-5 w-5" />} label="Unfriend" onClick={() => setStep({ k: "confirm", a: "unfriend" })} />}
                {h.block && <Item tone="danger" icon={<Ban className="h-5 w-5" />} label="Block" sub="They can't message or add you" onClick={() => setStep({ k: "confirm", a: "block" })} />}
                {h.report && <Item tone="warn" icon={<Flag className="h-5 w-5" />} label="Report player" sub="Tell our team what happened" onClick={() => setStep({ k: "report" })} />}
                <button onClick={onClose} className="mt-2 h-12 w-full rounded-full bg-surface text-[16px] font-extrabold transition active:scale-[0.98]">Cancel</button>
              </div>
            )}

            {step.k === "confirm" && (
              <div className="border-t border-line pt-4">
                <h2 className="text-[20px] font-extrabold">{COPY[step.a].title(player.name)}</h2>
                <p className="mt-1.5 text-[14.5px] leading-snug text-ink2">{COPY[step.a].body}</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button onClick={() => setStep({ k: "menu" })} className="h-12 rounded-full bg-surface text-[16px] font-extrabold active:scale-[0.98]">Cancel</button>
                  <button disabled={busy} onClick={() => void run(step.a)} className="h-12 rounded-full bg-[#E5484D] text-[16px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(229,72,77,.7)] transition active:scale-[0.98] disabled:opacity-60">{busy ? "…" : COPY[step.a].cta}</button>
                </div>
              </div>
            )}

            {step.k === "report" && (
              <div className="border-t border-line pt-3">
                <h2 className="text-[18px] font-extrabold">Why are you reporting {player.name}?</h2>
                <div role="radiogroup" aria-label="Reason" className="mt-2 grid gap-1.5">
                  {REPORT_REASONS.map((r) => (
                    <button key={r} role="radio" aria-checked={reason === r} onClick={() => setReason(r)} className={cn("flex items-center gap-3 rounded-[16px] px-3.5 py-2.5 text-left text-[15px] font-bold transition", reason === r ? "bg-brand-tint ring-2 ring-brand" : "bg-soft")}>
                      <span className={cn("grid h-5 w-5 place-items-center rounded-full border-2", reason === r ? "border-[#0FA898]" : "border-ink2/40")}>{reason === r && <span className="h-2.5 w-2.5 rounded-full bg-[#0FA898]" />}</span>{r}
                    </button>))}
                </div>
                <textarea aria-label="More details (optional)" value={details} onChange={(e) => setDetails(e.target.value.slice(0, 300))} placeholder="More details (optional)" className="mt-3 h-20 w-full resize-none rounded-[16px] bg-soft p-3 text-[15px] font-semibold outline-none focus:ring-2 focus:ring-brand" />
                <button disabled={busy} onClick={() => void sendReport()} className="mt-3 h-12 w-full rounded-full bg-ink text-[16px] font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60">{busy ? "Sending…" : "Send report"}</button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
