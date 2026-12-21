"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Star } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { Chip } from "@/components/cards/ui";
import { loadInbox, setInboxStatus, type InboxItem, type InboxStatus } from "@/lib/inbox";
import { logAudit } from "@/lib/moderation";
import { cn, timeAgo } from "@/lib/utils";
import { Badge, Card, PageTitle } from "@/features/admin/ui";

type Filter = "all" | "feedback" | "report" | "new";

export default function InboxAdmin() {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const refresh = useCallback(async () => setItems(await loadInbox()), []);
  useEffect(() => { void refresh(); }, [refresh]);
  const rows = useMemo(() => (items ?? []).filter((i) => filter === "all" || (filter === "new" ? i.status === "new" : i.kind === filter)), [items, filter]);
  const mark = async (i: InboxItem, status: InboxStatus) => { await setInboxStatus(i.id, status); logAudit("Inbox", i.id, `${i.kind} → ${status}`); void refresh(); };
  const news = (items ?? []).filter((i) => i.status === "new").length;

  return (
    <div>
      <PageTitle title="Inbox" sub="Feedback and reports sent by players from Settings." action={<Button size="sm" variant="soft" icon={<RefreshCw className="h-4 w-4" />} onClick={refresh}>Refresh</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {([["all", "All"], ["new", `New${news ? ` (${news})` : ""}`], ["feedback", "Feedback"], ["report", "Reports"]] as [Filter, string][]).map(([id, l]) => <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>{l}</Chip>)}
      </div>
      {items === null ? <p className="p-10 text-center text-ink2">Loading…</p> : rows.length === 0 ? <p className="rounded-[24px] border border-dashed border-line p-10 text-center text-ink2">Nothing here yet.</p> : (
        <ul className="space-y-3">{rows.map((i) => (
          <li key={i.id}><Card className={cn(i.status === "resolved" && "opacity-60")}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={i.kind === "report" ? "coral" : "brand"}>{i.kind === "report" ? "Report" : "Feedback"}</Badge><Badge>{i.category}</Badge>
              {i.status === "new" && <Badge tone="orange">New</Badge>}{i.status === "resolved" && <Badge tone="blue">Resolved</Badge>}
              {i.rating ? <span className="inline-flex" aria-label={`${i.rating} of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("h-4 w-4", n <= i.rating! ? "fill-[#FFD60A] text-[#E0B800]" : "text-ink2/30")} aria-hidden />)}</span> : null}
              <span className="ml-auto text-[12.5px] text-ink2">{timeAgo(i.at)}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-[15px]">{i.message}</p>
            <p className="mt-2 text-[13px] text-ink2">From <b>{i.from}</b>{i.target ? <> · about <b>{i.target}</b></> : null}</p>
            <div className="mt-3 flex gap-2">
              {i.status !== "seen" && i.status !== "resolved" && <Button size="sm" variant="soft" onClick={() => mark(i, "seen")}>Mark seen</Button>}
              {i.status !== "resolved" ? <Button size="sm" onClick={() => mark(i, "resolved")}>Resolve</Button> : <Button size="sm" variant="soft" onClick={() => mark(i, "new")}>Reopen</Button>}
            </div>
          </Card></li>))}</ul>
      )}
    </div>
  );
}
