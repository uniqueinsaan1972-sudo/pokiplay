"use client";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Code2, LifeBuoy, LogOut, User, Shield, Bell, Volume2, Palette, Accessibility, KeyRound } from "lucide-react";
import { PageHeading } from "@/components/layout/AppShell";
import { Segmented, Toggle, Field, inputCls } from "@/components/cards/ui";
import { Modal } from "@/components/modals/Modal";
import { Button } from "@/components/buttons/Button";
import { ACCENTS } from "@/config/theme";
import { useApp } from "@/lib/store";
import { submitIdentity, upsertFromApp, useUsers, userKey } from "@/lib/moderation";
import { sfx } from "@/lib/sound";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AccentKey } from "@/types";

// PAGE 16 — Settings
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

export default function Settings() {
  const { user, settings: s, updateSettings, logout } = useApp();
  const router = useRouter();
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
  const n = (k: keyof typeof s.notif) => <Toggle label={k} checked={s.notif[k]} onChange={(v) => updateSettings({ notif: { ...s.notif, [k]: v } })} />;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeading title="Settings" back />

      <Group title="Account" Icon={User}>
        <Row label="Email" sub={user.email}><span className="rounded-full bg-white px-3 py-1 text-[12px] font-extrabold">{user.verified ? "Verified" : "Unverified"}</span></Row>
        <Row label="Identity" sub={idStatus === "verified" ? "Your identity is verified" : idStatus === "pending" ? "Under review — usually within a day" : idStatus === "rejected" ? (me?.identity.note || "Not approved — you can resubmit") : "Verify to earn a ✔ badge"}>
          {idStatus === "verified" ? <span className="flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-extrabold"><BadgeCheck className="h-4 w-4" aria-hidden />Verified</span>
            : idStatus === "pending" ? <span className="rounded-full bg-white px-3 py-1 text-[12px] font-extrabold">Pending</span>
            : <Button size="sm" variant="soft" onClick={() => setIdOpen(true)}>{idStatus === "rejected" ? "Resubmit" : "Verify"}</Button>}
        </Row>
        <button onClick={() => setPw(true)} className="flex w-full items-center justify-between px-4 py-4 text-left font-bold"><span className="flex items-center gap-2"><KeyRound className="h-4 w-4" aria-hidden />Change password</span><ChevronRight className="h-5 w-5 text-ink2" /></button>
      </Group>

      <Group title="Profile" Icon={User}>
        <Link href="/profile" className="flex items-center justify-between px-4 py-4 font-bold">Edit avatar, username & bio<ChevronRight className="h-5 w-5 text-ink2" /></Link>
      </Group>

      <Group title="Privacy" Icon={Shield}>
        <Row label="Profile visible to"><div className="w-44"><Segmented value={s.profileVisibility} onChange={(v) => updateSettings({ profileVisibility: v })} options={[{ id: "everyone", label: "All" }, { id: "friends", label: "Friends" }]} className="bg-white" /></div></Row>
        <Row label="Room invites from"><div className="w-44"><Segmented value={s.roomInvites} onChange={(v) => updateSettings({ roomInvites: v })} options={[{ id: "everyone", label: "All" }, { id: "friends", label: "Friends" }]} className="bg-white" /></div></Row>
        <Row label="Show online status"><Toggle label="Show online status" checked={s.showOnline} onChange={(v) => updateSettings({ showOnline: v })} /></Row>
      </Group>

      <Group title="Notifications" Icon={Bell}>
        <Row label="Friend requests">{n("friends")}</Row><Row label="Room invitations">{n("rooms")}</Row><Row label="Game activity">{n("games")}</Row><Row label="Achievements">{n("achievements")}</Row><Row label="System">{n("system")}</Row>
      </Group>

      <Group title="Sound" Icon={Volume2}>
        <Row label="Sound effects"><Toggle label="Sound effects" checked={s.sound} onChange={(v) => { updateSettings({ sound: v }); if (v) setTimeout(sfx.good, 50); }} /></Row>
        <Row label="Volume"><input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => updateSettings({ volume: +e.target.value })} onPointerUp={() => sfx.pop()} className="w-40 accent-[#17191D]" /></Row>
        <Row label="Haptic feedback" sub="Vibration on supported phones"><Toggle label="Haptic feedback" checked={s.haptics} onChange={(v) => updateSettings({ haptics: v })} /></Row>
      </Group>

      <Group title="Appearance" Icon={Palette}>
        <Row label="Accent colour" sub="Aqua is the POKIPLAY signature">
          <div className="flex gap-2" role="radiogroup" aria-label="Accent colour">{(Object.keys(ACCENTS) as AccentKey[]).map((k) => <button key={k} role="radio" aria-checked={s.accent === k} aria-label={k} onClick={() => updateSettings({ accent: k })} className={cn("h-8 w-8 rounded-full transition active:scale-90", s.accent === k && "ring-2 ring-ink ring-offset-2")} style={{ background: ACCENTS[k].solid }} />)}</div>
        </Row>
        <Row label="Soft grey background"><Toggle label="Soft grey background" checked={s.softBg} onChange={(v) => updateSettings({ softBg: v })} /></Row>
        <Row label="Reduce animations" sub="Calmer transitions everywhere"><Toggle label="Reduce animations" checked={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} /></Row>
      </Group>

      <Group title="Accessibility" Icon={Accessibility}>
        <Row label="Larger text"><Toggle label="Larger text" checked={s.largeText} onChange={(v) => updateSettings({ largeText: v })} /></Row>
        <Row label="High contrast"><Toggle label="High contrast" checked={s.highContrast} onChange={(v) => updateSettings({ highContrast: v })} /></Row>
      </Group>

      <Group title="Help and support" Icon={LifeBuoy}>
        <Link href="/about" className="flex items-center justify-between px-4 py-4 font-bold">About, FAQ & contact<ChevronRight className="h-5 w-5 text-ink2" /></Link>
        <Link href="/developer" className="flex items-center justify-between px-4 py-4 font-bold"><span className="flex items-center gap-2"><Code2 className="h-4 w-4" aria-hidden />About the developer</span><ChevronRight className="h-5 w-5 text-ink2" /></Link>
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

      <Button variant="danger" size="lg" full icon={<LogOut className="h-5 w-5" />} onClick={() => { logout(); router.replace("/auth/login"); }}>Log out</Button>

      <Modal open={pw} onClose={() => setPw(false)} title="Change password">
        <Field label="New password" hint="At least 8 characters"><input type="password" className={inputCls} value={np} onChange={(e) => setNp(e.target.value)} autoComplete="new-password" /></Field>
        <Button full size="lg" className="mt-4" disabled={np.length < 8} onClick={() => { setPw(false); setNp(""); toast("Password updated", "🔐"); }}>Update password</Button>
      </Modal>
    </div>
  );
}
