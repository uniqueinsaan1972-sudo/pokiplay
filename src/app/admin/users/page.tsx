"use client";
import React, { useMemo, useState } from "react";
import { Ban, BadgeCheck, Download, Search, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { Button } from "@/components/buttons/Button";
import { Modal } from "@/components/modals/Modal";
import { banUser, banText, deleteUser, logAudit, setEmailVerified, setIdentity, setNotes, setRole, unbanUser, useUsers, type AdminUser } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn, timeAgo } from "@/lib/utils";
import { Badge, Drawer, PageTitle, smallInput } from "@/features/admin/ui";
import { IdBadge } from "@/features/admin/IdBadge";
import { download, fmtDate, toCsv } from "@/features/admin/util";

const REASONS = ["Cheating", "Harassment", "Inappropriate username", "Spam", "Underage", "Other"];
const DURATIONS: [string, number | null][] = [["1 day", 1], ["7 days", 7], ["30 days", 30], ["Permanent", null]];

function BanModal({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const [reason, setReason] = useState(REASONS[0]); const [extra, setExtra] = useState(""); const [dur, setDur] = useState<number | null>(7);
  if (!user) return <Modal open={false} onClose={onClose}>{null}</Modal>;
  return (
    <Modal open onClose={onClose} title={`Ban ${user.username}`}>
      <div className="space-y-4">
        <p className="text-[14px] text-ink2">They're signed out within seconds and can't log in until the ban ends or you lift it.</p>
        <div><p className="mb-2 text-[13.5px] font-bold">Reason</p><div className="flex flex-wrap gap-2">{REASONS.map((r) => <button key={r} onClick={() => setReason(r)} aria-pressed={reason === r} className={cn("rounded-full px-3.5 py-2 text-[13.5px] font-bold", reason === r ? "bg-ink text-white" : "bg-surface")}>{r}</button>)}</div>
          <input className={cn(smallInput, "mt-2")} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Optional details (shown to the player)" aria-label="Details" /></div>
        <div><p className="mb-2 text-[13.5px] font-bold">Duration</p><div className="flex flex-wrap gap-2">{DURATIONS.map(([l, d]) => <button key={l} onClick={() => setDur(d)} aria-pressed={dur === d} className={cn("rounded-full px-3.5 py-2 text-[13.5px] font-bold", dur === d ? "bg-ink text-white" : "bg-surface")}>{l}</button>)}</div></div>
        <Button variant="danger" size="lg" full icon={<Ban className="h-5 w-5" />} onClick={() => { banUser(user.id, extra.trim() ? `${reason} — ${extra.trim()}` : reason, dur); toast(`${user.username} banned`, "🚫"); onClose(); }}>Ban user</Button>
      </div>
    </Modal>
  );
}

export default function UsersPage() {
  const users = useUsers();
  const [q, setQ] = useState(""); const [f, setF] = useState<"all" | "active" | "banned" | "pending" | "verified">("all");
  const [sort, setSort] = useState<"recent" | "joined" | "name" | "points">("recent");
  const [openId, setOpenId] = useState<string | null>(null); const [banFor, setBanFor] = useState<AdminUser | null>(null);
  const open = users.find((u) => u.id === openId) ?? null;
  const list = useMemo(() => users.filter((u) => {
    const t = q.trim().toLowerCase();
    if (t && !`${u.username} ${u.email}`.toLowerCase().includes(t)) return false;
    return f === "all" || (f === "active" && u.status === "active") || (f === "banned" && u.status === "banned") || (f === "pending" && u.identity.status === "pending") || (f === "verified" && u.identity.status === "verified");
  }).sort((a, b) => sort === "name" ? a.username.localeCompare(b.username) : sort === "joined" ? b.joined - a.joined : sort === "points" ? b.stats.points - a.stats.points : b.lastSeen - a.lastSeen), [users, q, f, sort]);
  const exportCsv = () => { download("pokiplay-users.csv", toCsv([["Username", "Email", "Status", "Identity", "Joined", "Last seen", "Played", "Wins", "Points", "Reports"], ...list.map((u) => [u.username, u.email, u.status, u.identity.status, fmtDate(u.joined), fmtDate(u.lastSeen), u.stats.played, u.stats.wins, u.stats.points, u.stats.reports])]), "text/csv"); logAudit("Exported users", "CSV", `${list.length} rows`); };
  const FILTERS = [["all", "All"], ["active", "Active"], ["banned", "Banned"], ["pending", "Identity pending"], ["verified", "Verified"]] as const;
  return (
    <div>
      <PageTitle title="Users" sub={`${users.length} accounts. Players appear here automatically when they sign up or log in.`} action={<Button variant="soft" size="sm" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>Export CSV</Button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" aria-hidden /><input className={cn(smallInput, "pl-10")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search username or email" aria-label="Search users" /></div>
        <select className={cn(smallInput, "w-auto")} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort"><option value="recent">Recently active</option><option value="joined">Newest</option><option value="name">Name A–Z</option><option value="points">Most points</option></select>
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">{FILTERS.map(([id, l]) => <button key={id} onClick={() => setF(id)} aria-pressed={f === id} className={cn("shrink-0 rounded-full px-4 py-2 text-[14px] font-bold", f === id ? "bg-ink text-white" : "bg-white text-ink2 ring-1 ring-line")}>{l}</button>)}</div>
      <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-card">
        {list.length === 0 ? <p className="p-10 text-center text-ink2">No users match.</p> : <ul className="divide-y divide-line">{list.map((u) => (
          <li key={u.id}><button onClick={() => setOpenId(u.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-soft">
            <Avatar avatar={u.avatar} size={44} />
            <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-extrabold"><span className="truncate">{u.username}</span>{u.identity.status === "verified" && <BadgeCheck className="h-4 w-4 shrink-0 text-blue" aria-label="Verified" />}{u.role === "moderator" && <Badge tone="violet">Mod</Badge>}</span><span className="block truncate text-[13px] text-ink2">{u.email}</span></span>
            <span className="hidden text-[13px] text-ink2 md:block">{u.stats.points} pts</span>
            <span className="hidden text-[13px] text-ink2 sm:block">{timeAgo(u.lastSeen)}</span>
            <span className="flex flex-col items-end gap-1 sm:flex-row sm:items-center">{u.status === "banned" ? <Badge tone="coral"><Ban className="h-3 w-3" aria-hidden />Banned</Badge> : <Badge tone="aqua">Active</Badge>}<span className="hidden md:inline"><IdBadge s={u.identity.status} /></span></span>
          </button></li>))}</ul>}
      </div>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title="User details">
        {open && (() => { const u = open; return (
          <div className="space-y-5">
            <div className="flex items-center gap-4"><Avatar avatar={u.avatar} size={68} ring /><div className="min-w-0"><h3 className="truncate font-display text-[22px] font-extrabold">{u.username}</h3><p className="truncate text-[14px] text-ink2">{u.email}</p><div className="mt-1.5 flex flex-wrap gap-1.5">{u.status === "banned" ? <Badge tone="coral">Banned</Badge> : <Badge tone="aqua">Active</Badge>}<IdBadge s={u.identity.status} />{u.emailVerified ? <Badge tone="blue">Email verified</Badge> : <Badge>Email unverified</Badge>}</div></div></div>
            {u.status === "banned" && u.ban && <div className="rounded-2xl bg-coral-tint p-4 text-[14px]"><p className="font-extrabold text-[#B8262E]">Currently banned</p><p className="mt-1">{banText(u.ban)}</p><p className="text-ink2">Since {fmtDate(u.ban.at)}</p><Button className="mt-3" size="sm" variant="dark" icon={<UserCheck className="h-4 w-4" />} onClick={() => { unbanUser(u.id); toast(`${u.username} unbanned`, "✅"); }}>Lift ban</Button></div>}
            <dl className="grid grid-cols-2 gap-3 text-[14px]">{([["Joined", fmtDate(u.joined)], ["Last seen", fmtDate(u.lastSeen)], ["Country", u.country], ["Device", u.device], ["Games played", u.stats.played], ["Wins", u.stats.wins], ["Points", u.stats.points], ["Reports against", u.stats.reports]] as [string, React.ReactNode][]).map(([k, v]) => <div key={k} className="rounded-2xl bg-soft p-3"><dt className="text-[12px] font-bold text-ink2">{k}</dt><dd className="mt-0.5 break-words font-extrabold">{v}</dd></div>)}</dl>
            <div className="rounded-2xl border border-line p-4"><h4 className="flex items-center gap-2 font-extrabold"><ShieldCheck className="h-4 w-4" aria-hidden />Identity</h4>
              {u.identity.status === "unverified" ? <p className="mt-1 text-[14px] text-ink2">No documents submitted.</p> : <dl className="mt-2 space-y-1 text-[14px]"><div className="flex justify-between gap-3"><dt className="text-ink2">Legal name</dt><dd className="font-bold">{u.identity.legalName}</dd></div><div className="flex justify-between gap-3"><dt className="text-ink2">Document</dt><dd className="font-bold">{u.identity.docType} ••{u.identity.docLast4}</dd></div><div className="flex justify-between gap-3"><dt className="text-ink2">Submitted</dt><dd className="font-bold">{fmtDate(u.identity.submittedAt)}</dd></div>{u.identity.note && <p className="rounded-xl bg-soft p-2 text-ink2">Note: {u.identity.note}</p>}</dl>}
              <div className="mt-3 flex flex-wrap gap-2">{u.identity.status !== "verified" && <Button size="sm" onClick={() => { setIdentity(u.id, "verified"); toast("Identity verified", "✅"); }}>Mark verified</Button>}{u.identity.status === "pending" && <Button size="sm" variant="soft" onClick={() => { const n = prompt("Reason for rejection (shown to the player):") ?? ""; if (n.trim()) { setIdentity(u.id, "rejected", n.trim()); toast("Rejected", "❌"); } }}>Reject</Button>}{u.identity.status !== "unverified" && <Button size="sm" variant="soft" onClick={() => setIdentity(u.id, "unverified")}>Reset</Button>}</div></div>
            <label className="block"><span className="mb-1 block text-[13.5px] font-bold">Private admin notes</span><textarea className={cn(smallInput, "h-24 py-2")} defaultValue={u.notes} key={u.id} onBlur={(e) => { if (e.target.value !== u.notes) { setNotes(u.id, e.target.value); toast("Notes saved", "📝"); } }} /></label>
            {u.banHistory.length > 0 && <div><h4 className="mb-2 font-extrabold">Ban history</h4><ul className="space-y-2 text-[13.5px]">{u.banHistory.map((b, i) => <li key={i} className="rounded-xl bg-soft p-3"><b>{b.reason}</b><br /><span className="text-ink2">{fmtDate(b.at)} · {b.until === null ? "permanent" : `until ${fmtDate(b.until)}`}{b.liftedAt ? ` · lifted ${fmtDate(b.liftedAt)}` : ""}</span></li>)}</ul></div>}
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              {u.status === "active" && <Button variant="danger" icon={<Ban className="h-4 w-4" />} onClick={() => setBanFor(u)}>Ban user</Button>}
              <Button variant="soft" onClick={() => setEmailVerified(u.id, !u.emailVerified)}>{u.emailVerified ? "Mark email unverified" : "Mark email verified"}</Button>
              <Button variant="soft" onClick={() => setRole(u.id, u.role === "user" ? "moderator" : "user")}>{u.role === "user" ? "Make moderator" : "Remove moderator"}</Button>
              <Button variant="ghost" className="text-[#B8262E]" icon={<Trash2 className="h-4 w-4" />} onClick={() => { if (confirm(`Delete ${u.username}'s record permanently?\n\nIf they log in again a fresh record is created. To block them, ban instead.`)) { deleteUser(u.id); setOpenId(null); toast("User deleted", "🗑️"); } }}>Delete</Button>
            </div>
          </div>); })()}
      </Drawer>
      <BanModal user={banFor} onClose={() => setBanFor(null)} />
    </div>
  );
}
