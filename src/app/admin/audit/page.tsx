"use client";
import React, { useMemo, useState } from "react";
import { Download, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { clearAudit, useAudit } from "@/lib/moderation";
import { cn } from "@/lib/utils";
import { PageTitle, smallInput } from "@/features/admin/ui";
import { download, fmtDate, toCsv } from "@/features/admin/util";

export default function AuditPage() {
  const log = useAudit(); const [q, setQ] = useState("");
  const rows = useMemo(() => log.filter((a) => !q.trim() || `${a.action} ${a.target} ${a.detail} ${a.admin}`.toLowerCase().includes(q.trim().toLowerCase())), [log, q]);
  return (
    <div>
      <PageTitle title="Audit log" sub="Every ban, review, content edit and settings change made in this panel." action={<div className="flex gap-2">
        <Button size="sm" variant="soft" icon={<Download className="h-4 w-4" />} disabled={!rows.length} onClick={() => download("pokiplay-audit.csv", toCsv([["When", "Admin", "Action", "Target", "Detail"], ...rows.map((a) => [fmtDate(a.at), a.admin, a.action, a.target, a.detail])]), "text/csv")}>Export CSV</Button>
        <Button size="sm" variant="soft" icon={<Trash2 className="h-4 w-4" />} disabled={!log.length} onClick={() => { if (confirm("Clear the whole audit log? This can't be undone.")) clearAudit(); }}>Clear</Button></div>} />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" aria-hidden /><input className={cn(smallInput, "pl-10")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by action, user or detail" aria-label="Filter log" /></div>
      <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-card">
        {rows.length === 0 ? <p className="p-10 text-center text-ink2">{log.length ? "Nothing matches." : "No activity recorded yet."}</p> :
          <ul className="divide-y divide-line">{rows.map((a) => <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-3 text-[14px]"><b className="min-w-[9rem]">{a.action}</b><span className="min-w-0 flex-1 break-words text-ink2">{a.target}{a.detail ? ` — ${a.detail}` : ""}</span><span className="text-[12.5px] text-ink2">{a.admin} · {fmtDate(a.at)}</span></li>)}</ul>}
      </div>
    </div>
  );
}
