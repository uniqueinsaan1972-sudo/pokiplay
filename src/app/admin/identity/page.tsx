"use client";
import React, { useState } from "react";
import { BadgeCheck, Check, X } from "lucide-react";
import { Avatar } from "@/components/cards/Avatar";
import { Button } from "@/components/buttons/Button";
import { setIdentity, useUsers } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { timeAgo } from "@/lib/utils";
import { Card, PageTitle, smallInput } from "@/features/admin/ui";
import { IdBadge } from "@/features/admin/IdBadge";

export default function IdentityPage() {
  const users = useUsers();
  const [note, setNote] = useState<Record<string, string>>({});
  const pending = users.filter((u) => u.identity.status === "pending").sort((a, b) => (a.identity.submittedAt ?? 0) - (b.identity.submittedAt ?? 0));
  const done = users.filter((u) => u.identity.status === "verified" || u.identity.status === "rejected").sort((a, b) => (b.identity.reviewedAt ?? 0) - (a.identity.reviewedAt ?? 0));
  return (
    <div>
      <PageTitle title="Identity verification" sub="Players can submit a document type, legal name and the last 4 digits from Settings. Approved players get a ✔ badge. No document images are collected in this build." />
      <h2 className="mb-3 text-[18px] font-extrabold">Waiting for review ({pending.length})</h2>
      {pending.length === 0 ? <Card><p className="py-6 text-center text-ink2">🎉 Nothing waiting — you're all caught up.</p></Card> :
        <ul className="grid gap-4 md:grid-cols-2">{pending.map((u) => (
          <li key={u.id}><Card>
            <div className="flex items-center gap-3"><Avatar avatar={u.avatar} size={48} /><div className="min-w-0"><p className="truncate font-extrabold">{u.username}</p><p className="truncate text-[13px] text-ink2">{u.email}</p></div><span className="ml-auto text-[12.5px] text-ink2">{timeAgo(u.identity.submittedAt ?? Date.now())}</span></div>
            <dl className="mt-3 space-y-1.5 rounded-2xl bg-soft p-3 text-[14px]"><div className="flex justify-between gap-3"><dt className="text-ink2">Legal name</dt><dd className="font-bold">{u.identity.legalName}</dd></div><div className="flex justify-between gap-3"><dt className="text-ink2">Document</dt><dd className="font-bold">{u.identity.docType} ••{u.identity.docLast4}</dd></div></dl>
            <input className={`${smallInput} mt-3`} placeholder="Note (required when rejecting)" value={note[u.id] ?? ""} onChange={(e) => setNote({ ...note, [u.id]: e.target.value })} aria-label="Reviewer note" />
            <div className="mt-3 flex gap-2"><Button full icon={<Check className="h-4 w-4" />} onClick={() => { setIdentity(u.id, "verified", note[u.id]?.trim()); toast(`${u.username} verified`, "✅"); }}>Approve</Button>
              <Button full variant="soft" icon={<X className="h-4 w-4" />} onClick={() => { const n = note[u.id]?.trim(); if (!n) return toast("Add a note so the player knows why", "⚠️"); setIdentity(u.id, "rejected", n); toast("Rejected", "❌"); }}>Reject</Button></div>
          </Card></li>))}</ul>}
      <h2 className="mb-3 mt-8 text-[18px] font-extrabold">Reviewed</h2>
      <Card><ul className="divide-y divide-line">{done.length === 0 && <li className="py-4 text-ink2">None yet.</li>}{done.map((u) => (
        <li key={u.id} className="flex items-center gap-3 py-3"><Avatar avatar={u.avatar} size={40} /><div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 truncate font-bold">{u.username}{u.identity.status === "verified" && <BadgeCheck className="h-4 w-4 text-blue" aria-hidden />}</p><p className="truncate text-[13px] text-ink2">{u.identity.docType} · {u.identity.note || "No note"}</p></div><IdBadge s={u.identity.status} />
          <Button size="sm" variant="soft" onClick={() => setIdentity(u.id, "pending")}>Re-open</Button></li>))}</ul></Card>
    </div>
  );
}
