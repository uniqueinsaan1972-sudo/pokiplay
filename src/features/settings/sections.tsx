"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Accessibility, BadgeCheck, Bell, ChevronRight, KeyRound, LifeBuoy, Palette, Shield, Star, User, Volume2 } from "lucide-react";
import { Chip, Segmented, Toggle, Field, inputCls } from "@/components/cards/ui";
import { Mascot } from "@/components/cards/Logo";
import { Modal } from "@/components/modals/Modal";
import { Button, LinkButton } from "@/components/buttons/Button";
import { DeveloperContent } from "@/features/developer/DeveloperContent";
import { ACCENTS } from "@/config/theme";
import { useApp } from "@/lib/store";
import { submitIdentity, upsertFromApp, useUsers, userKey } from "@/lib/moderation";
import { submitInbox } from "@/lib/inbox";
import { listBlocks, unblockUser, type Blocked } from "@/lib/safety";
import { toAvatar } from "@/lib/profile";
import { Avatar } from "@/components/cards/Avatar";
import { isSupabaseConfigured } from "@/lib/supabase";
import { sfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AccentKey } from "@/types";

function Group({ title, Icon, children }: { title: string; Icon: typeof User; children: React.ReactNode }) {
  return (
    <section className="mb-6" aria-labelledby={`g-${title}`}>
      <h2 id={`g-${title}`} className="mb-2 flex items-center gap-2 px-2 text-[13px] font-extrabold uppercase tracking-wide text-ink2"><Icon className="h-4 w-4" aria-hidden />{title}</h2>
      <div className="divide-y divide-line overflow-hidden rounded-[24px] bg-soft">{children}</div>
    </section>
  );
}
const Row = ({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) => (
  <div className="flex min-h-[60px] items-center justify-between gap-4 px-4 py-3"><div className="min-w-0"><p className="font-bold">{label}</p>{sub && <p className="text-[13px] text-ink2">{sub}</p>}</div>{children}</div>
);
export function AccountSection() {
  const { user } = useApp();
  const [pw, setPw] = useState(false);
  const users = useUsers();
  const [idOpen, setIdOpen] = useState(false);
  const [idDoc, setIdDoc] = useState("National ID");
  const [idName, setIdName] = useState("");
  const [idLast, setIdLast] = useState("");
  const me = user ? users.find((u) => u.id === userKey(user.email, user.username)) : undefined;
  const idStatus = me?.identity.status ?? "unverified";
  const [np, setNp] = useState("");
  if (!user) return null;
  return (
    <>
      <Group title="Account" Icon={User}>
        <Row label="Email" sub={user.email}><span className="rounded-full bg-white px-3 py-1 text-[12px] font-extrabold">{user.verified ? "Verified" : "Unverified"}</span></Row>
        {isSupabaseConfigured ? <Row label="Identity" sub="Identity verification isn't available yet"><span className="rounded-full bg-white px-3 py-1 text-[12px] font-extrabold">Coming soon</span></Row> : (
        <Row label="Identity" sub={idStatus === "verified" ? "Your identity is verified" : idStatus === "pending" ? "Under review — usually within a day" : idStatus === "rejected" ? (me?.identity.note || "Not approved — you can resubmit") : "Verify to earn a ✔ badge"}>
          {idStatus === "verified" ? <span className="flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-extrabold"><BadgeCheck className="h-4 w-4" aria-hidden />Verified</span>
            : idStatus === "pending" ? <span className="rounded-full bg-white px-3 py-1 text-[12px] font-extrabold">Pending</span>
            : <Button size="sm" variant="soft" onClick={() => setIdOpen(true)}>{idStatus === "rejected" ? "Resubmit" : "Verify"}</Button>}
        </Row>
        )}
        <button onClick={() => setPw(true)} className="flex w-full items-center justify-between px-4 py-4 text-left font-bold"><span className="flex items-center gap-2"><KeyRound className="h-4 w-4" aria-hidden />Change password</span><ChevronRight className="h-5 w-5 text-ink2" /></button>
      </Group>

      <Modal open={idOpen} onClose={() => setIdOpen(false)} title="Verify your identity">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault();
          if (!user || idName.trim().length < 3 || !/^\d{4}$/.test(idLast)) { toast("Enter your full name and the last 4 digits of the document", "⚠️"); return; }
          upsertFromApp({ email: user.email, username: user.username, avatar: user.avatar, emailVerified: user.verified });
          submitIdentity(userKey(user.email, user.username), { docType: idDoc, legalName: idName.trim(), docLast4: idLast });
          setIdOpen(false); toast("Submitted — we'll review it soon", "🪪"); }}>
          <p className="text-[14px] text-ink2">Only a reviewer can see these details. In this demo nothing leaves your browser, and no document photo is collected.</p>
          <Field label="Document type"><select className={inputCls} value={idDoc} onChange={(e) => setIdDoc(e.target.value)}>{["National ID", "Passport", "Driver licence"].map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Full legal name"><input className={inputCls} value={idName} onChange={(e) => setIdName(e.target.value)} autoComplete="name" /></Field>
          <Field label="Last 4 digits of the document"><input className={inputCls} inputMode="numeric" maxLength={4} value={idLast} onChange={(e) => setIdLast(e.target.value.replace(/\D/g, ""))} /></Field>
          <Button type="submit" size="lg" full>Submit for review</Button>
        </form>
      </Modal>

      <Modal open={pw} onClose={() => setPw(false)} title="Change password">
        <Field label="New password" hint="At least 8 characters"><input type="password" className={inputCls} value={np} onChange={(e) => setNp(e.target.value)} autoComplete="new-password" /></Field>
        <Button full size="lg" className="mt-4" disabled={np.length < 8} onClick={() => { setPw(false); setNp(""); toast("Password updated", "🔐"); }}>Update password</Button>
      </Modal>
    </>
  );
}

export function ProfileSection() {
  return (
    <Group title="Profile" Icon={User}>
      <Link href="/profile" className="flex items-center justify-between px-4 py-4 font-bold">Profile picture, username & bio<ChevronRight className="h-5 w-5 text-ink2" /></Link>
      <Link href="/profile" className="flex items-center justify-between px-4 py-4 font-bold">Achievements, frames & game history<ChevronRight className="h-5 w-5 text-ink2" /></Link>
    </Group>
  );
}

function BlockedPlayers() {
  const [list, setList] = useState<Blocked[] | null>(null);
  useEffect(() => { if (isSupabaseConfigured) void listBlocks().then(setList); }, []);
  if (!isSupabaseConfigured || list === null) return null;
  return (
    <Group title="Blocked players" Icon={Shield}>
      {list.length === 0 ? <p className="px-4 py-4 text-[14px] text-ink2">You haven&apos;t blocked anyone.</p> : list.map((b) => (
        <div key={b.user_id} className="flex items-center gap-3 px-4 py-3">
          <Avatar avatar={toAvatar(b.avatar_emoji, b.avatar_color, b.avatar_url)} size={42} />
          <span className="min-w-0 flex-1 truncate text-[15.5px] font-bold">{b.username}</span>
          <Button size="sm" variant="soft" onClick={async () => { const r = await unblockUser(b.user_id); if (r.ok) { setList((l) => (l ?? []).filter((x) => x.user_id !== b.user_id)); toast(`${b.username} unblocked`, "✅"); } else toast(r.error ?? "Couldn't unblock", "⚠️"); }}>Unblock</Button>
        </div>
      ))}
    </Group>
  );
}

export function PrivacySection() {
  const { user, settings: s, updateSettings } = useApp();
  if (!user) return null;
  return (
    <>
      <Group title="Privacy" Icon={Shield}>
        <Row label="Profile visible to"><div className="w-44"><Segmented value={s.profileVisibility} onChange={(v) => updateSettings({ profileVisibility: v })} options={[{ id: "everyone", label: "All" }, { id: "friends", label: "Friends" }]} className="bg-white" /></div></Row>
        <Row label="Room invites from"><div className="w-44"><Segmented value={s.roomInvites} onChange={(v) => updateSettings({ roomInvites: v })} options={[{ id: "everyone", label: "All" }, { id: "friends", label: "Friends" }]} className="bg-white" /></div></Row>
        <Row label="Show online status"><Toggle label="Show online status" checked={s.showOnline} onChange={(v) => updateSettings({ showOnline: v })} /></Row>
      </Group>
      <BlockedPlayers />
    </>
  );
}

export function NotificationsSection() {
  const { user, settings: s, updateSettings } = useApp();
  if (!user) return null;
  const n = (k: keyof typeof s.notif) => <Toggle label={k} checked={s.notif[k]} onChange={(v) => updateSettings({ notif: { ...s.notif, [k]: v } })} />;
  return (
    <>
      <Group title="Notifications" Icon={Bell}>
        <Row label="Friend requests">{n("friends")}</Row><Row label="Room invitations">{n("rooms")}</Row><Row label="Game activity">{n("games")}</Row><Row label="Achievements">{n("achievements")}</Row><Row label="System">{n("system")}</Row>
      </Group>
    </>
  );
}

export function SoundSection() {
  const { user, settings: s, updateSettings } = useApp();
  if (!user) return null;
  return (
    <>
      <Group title="Sound" Icon={Volume2}>
        <Row label="Sound effects"><Toggle label="Sound effects" checked={s.sound} onChange={(v) => { updateSettings({ sound: v }); if (v) setTimeout(sfx.good, 50); }} /></Row>
        <Row label="Volume"><input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => updateSettings({ volume: +e.target.value })} onPointerUp={() => sfx.pop()} className="w-40 accent-[#17191D]" /></Row>
        <Row label="Haptic feedback" sub="Vibration on supported phones"><Toggle label="Haptic feedback" checked={s.haptics} onChange={(v) => updateSettings({ haptics: v })} /></Row>
      </Group>
    </>
  );
}

export function AppearanceSection() {
  const { user, settings: s, updateSettings } = useApp();
  if (!user) return null;
  return (
    <>
      <Group title="Appearance" Icon={Palette}>
        <Row label="Accent colour" sub="Aqua is the POKIPLAY signature">
          <div className="flex gap-2" role="radiogroup" aria-label="Accent colour">{(Object.keys(ACCENTS) as AccentKey[]).map((k) => <button key={k} role="radio" aria-checked={s.accent === k} aria-label={k} onClick={() => updateSettings({ accent: k })} className={cn("h-8 w-8 rounded-full transition active:scale-90", s.accent === k && "ring-2 ring-ink ring-offset-2")} style={{ background: ACCENTS[k].solid }} />)}</div>
        </Row>
        <Row label="Soft grey background"><Toggle label="Soft grey background" checked={s.softBg} onChange={(v) => updateSettings({ softBg: v })} /></Row>
        <Row label="Reduce animations" sub="Calmer transitions everywhere"><Toggle label="Reduce animations" checked={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} /></Row>
      </Group>
    </>
  );
}

export function AccessibilitySection() {
  const { user, settings: s, updateSettings } = useApp();
  if (!user) return null;
  return (
    <>
      <Group title="Accessibility" Icon={Accessibility}>
        <Row label="Larger text"><Toggle label="Larger text" checked={s.largeText} onChange={(v) => updateSettings({ largeText: v })} /></Row>
        <Row label="High contrast"><Toggle label="High contrast" checked={s.highContrast} onChange={(v) => updateSettings({ highContrast: v })} /></Row>
      </Group>
    </>
  );
}

export function HelpSection() {
  return (
    <>
      <Group title="Help and support" Icon={LifeBuoy}>
        <Link href="/about" className="flex items-center justify-between px-4 py-4 font-bold">About, FAQ & contact support<ChevronRight className="h-5 w-5 text-ink2" /></Link>
        <Link href="/about#privacy" className="flex items-center justify-between px-4 py-4 font-bold">Privacy policy & terms<ChevronRight className="h-5 w-5 text-ink2" /></Link>
      </Group>
      <p className="px-2 text-[13.5px] text-ink2">Something to tell us? Use <b>Feedback</b> or <b>Report a problem</b> at the bottom of Settings.</p>
    </>
  );
}

export const DeveloperSection = () => <DeveloperContent />;

const CATS_FEEDBACK = ["Idea", "Compliment", "Bug", "Other"];
const CATS_REPORT = ["Player", "Bug", "Content", "Other"];

function Done({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[28px] bg-soft p-8 text-center">
      <div className="grid place-items-center"><Mascot mood="heart" size={170} /></div>
      <h2 className="mt-2 text-[24px] font-extrabold">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-[15px] text-ink2">{body}</p>
      <LinkButton href="/settings" variant="soft" className="mt-5">Back to settings</LinkButton>
    </div>
  );
}

export function FeedbackSection() {
  const { user } = useApp();
  const [rating, setRating] = useState(0);
  const [cat, setCat] = useState("Idea");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  if (!user) return null;
  if (sent) return <Done title="Thank you!" body="Your feedback goes straight to the developer. It really helps make POKIPLAY better." />;
  const ok = msg.trim().length >= 10 && rating > 0;
  const send = async () => {
    setBusy(true); setErr("");
    const r = await submitInbox({ kind: "feedback", category: cat, rating, message: msg.trim(), from: user.username });
    setBusy(false);
    if (r.ok) { setSent(true); sfx.good(); } else setErr(r.error ?? "Couldn't send. Please try again.");
  };
  return (
    <div className="space-y-5 rounded-[28px] bg-soft p-5">
      <div><p className="mb-2 text-[14px] font-extrabold">How is POKIPLAY so far?</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded-full p-1 transition active:scale-90"><Star className={cn("h-9 w-9", n <= rating ? "fill-[#FFD60A] text-[#E0B800]" : "text-ink2/40")} aria-hidden /></button>))}</div></div>
      <div><p className="mb-2 text-[14px] font-extrabold">What is it about?</p><div className="flex flex-wrap gap-2">{CATS_FEEDBACK.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div></div>
      <Field label="Your message" hint={`${msg.length}/500`}><textarea className={cn(inputCls, "h-32 resize-none py-3")} maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tell us what you like, or what could be better…" /></Field>
      {err && <p role="alert" className="rounded-2xl bg-coral-tint p-3 text-[13.5px] font-semibold text-[#D6343C]">{err}</p>}
      <Button full size="lg" disabled={!ok} loading={busy} onClick={send}>Send feedback</Button>
      {!ok && <p className="text-center text-[12.5px] text-ink2">Choose a star rating and write at least 10 characters.</p>}
    </div>
  );
}

export function ReportSection() {
  const { user } = useApp();
  const [cat, setCat] = useState("Player");
  const [target, setTarget] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  if (!user) return null;
  if (sent) return <Done title="Report received" body="Thanks for helping keep POKIPLAY friendly. Our team will review it." />;
  const ok = msg.trim().length >= 10 && (cat !== "Player" || target.trim().length >= 2);
  const send = async () => {
    setBusy(true); setErr("");
    const r = await submitInbox({ kind: "report", category: cat, target: cat === "Player" ? target.trim() : undefined, message: msg.trim(), from: user.username });
    setBusy(false);
    if (r.ok) setSent(true); else setErr(r.error ?? "Couldn't send. Please try again.");
  };
  return (
    <div className="space-y-5 rounded-[28px] bg-soft p-5">
      <div><p className="mb-2 text-[14px] font-extrabold">What do you want to report?</p><div className="flex flex-wrap gap-2">{CATS_REPORT.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div></div>
      {cat === "Player" && <Field label="Player's username"><input className={inputCls} value={target} maxLength={24} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. ToxicTim" /></Field>}
      <Field label="What happened?" hint={`${msg.length}/500`}><textarea className={cn(inputCls, "h-32 resize-none py-3")} maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Describe what happened, and when." /></Field>
      {err && <p role="alert" className="rounded-2xl bg-coral-tint p-3 text-[13.5px] font-semibold text-[#D6343C]">{err}</p>}
      <Button full size="lg" variant="dark" disabled={!ok} loading={busy} onClick={send}>Send report</Button>
      <p className="text-center text-[12.5px] text-ink2">If someone is in danger, contact your local emergency services first.</p>
    </div>
  );
}
