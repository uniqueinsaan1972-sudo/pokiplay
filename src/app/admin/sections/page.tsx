"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { SECTIONS_DEFAULT, type GameSection } from "@/config/sections";
import { GAMES } from "@/config/games";
import { resetOverride, setOverride, useContent, validate } from "@/lib/content";
import { logAudit } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge, Card, PageTitle, smallInput } from "@/features/admin/ui";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "section";

export default function SectionsAdmin() {
  const stored = useContent().sections;
  const [draft, setDraft] = useState<GameSection[]>(stored);
  useEffect(() => { setDraft(stored); }, [stored]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(stored), [draft, stored]);
  const valid = validate("sections", draft);

  const patch = (id: string, p: Partial<GameSection>) => setDraft((d) => d.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const move = (i: number, dir: -1 | 1) => setDraft((d) => { const n = [...d], j = i + dir; if (j < 0 || j >= n.length) return d; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const toggleGame = (s: GameSection, gid: string) => patch(s.id, { gameIds: s.gameIds.includes(gid) ? s.gameIds.filter((x) => x !== gid) : [...s.gameIds, gid] });
  const add = () => { let id = "new-section", n = 1; while (draft.some((s) => s.id === id)) id = `new-section-${++n}`; setDraft([...draft, { id, title: "New section", emoji: "⭐", visible: true, gameIds: [] }]); };
  const save = () => { if (!valid) { toast("Every section needs a name (max 28 characters)", "⚠️"); return; } setOverride("sections", draft); logAudit("Edited game sections", "sections", draft.map((s) => s.title).join(", ")); toast("Sections saved — live now", "🧩"); };
  const reset = () => { if (confirm("Restore the default sections?")) { resetOverride("sections"); setDraft(SECTIONS_DEFAULT); logAudit("Reset game sections", "sections", ""); toast("Defaults restored", "↩️"); } };

  return (
    <div>
      <PageTitle title="Game sections" sub="Decide which games appear under Popular, Top picks, Best with cousins… Rename sections, reorder them, hide them or add new ones. They show on the Games page and Home." action={
        <div className="flex gap-2"><Button size="sm" variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>Defaults</Button><Button size="sm" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={add}>Add section</Button>
          <Button size="sm" icon={<Save className="h-4 w-4" />} disabled={!dirty || !valid} onClick={save}>Save changes</Button></div>} />
      {dirty && <p className="mb-3 rounded-2xl bg-orange-tint p-3 text-[13.5px] font-semibold text-[#a8530a]">You have unsaved changes{!valid && " — a section has no name"}.</p>}
      <ul className="space-y-3">
        {draft.map((s, i) => (
          <li key={s.id}><Card className={cn(!s.visible && "opacity-60")}>
            <div className="flex flex-wrap items-center gap-2">
              <input aria-label="Emoji" className={cn(smallInput, "emoji w-16 text-center text-[20px]")} maxLength={12} value={s.emoji} onChange={(e) => patch(s.id, { emoji: e.target.value })} />
              <input aria-label="Section name" className={cn(smallInput, "min-w-[10rem] flex-1 text-[16px] font-extrabold")} maxLength={28} value={s.title} onChange={(e) => patch(s.id, { title: e.target.value })} placeholder="Section name" />
              <Badge tone="brand">{s.gameIds.length} games</Badge>
              <Button size="sm" variant="soft" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} icon={<ArrowUp className="h-4 w-4" />} />
              <Button size="sm" variant="soft" aria-label="Move down" disabled={i === draft.length - 1} onClick={() => move(i, 1)} icon={<ArrowDown className="h-4 w-4" />} />
              <Button size="sm" variant="soft" onClick={() => patch(s.id, { visible: !s.visible })} icon={s.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}>{s.visible ? "Visible" : "Hidden"}</Button>
              <Button size="sm" variant="danger" aria-label={`Delete ${s.title}`} icon={<Trash2 className="h-4 w-4" />} onClick={() => { if (confirm(`Delete the "${s.title}" section?`)) setDraft(draft.filter((x) => x.id !== s.id)); }} />
            </div>
            <p className="mb-2 mt-4 text-[12.5px] font-extrabold text-ink2">Tap games to add or remove them (shown in the order you add them)</p>
            <div className="flex flex-wrap gap-1.5">{GAMES.map((g) => { const on = s.gameIds.includes(g.id); return (
              <button key={g.id} aria-pressed={on} onClick={() => toggleGame(s, g.id)} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold transition active:scale-95", on ? "bg-ink text-white" : "bg-surface text-ink2 hover:text-ink")}>
                {on && <span className="font-mono text-[11px] opacity-70">{s.gameIds.indexOf(g.id) + 1}</span>}{g.title}</button>); })}</div>
          </Card></li>
        ))}
      </ul>
      {draft.length === 0 && <p className="rounded-[24px] border border-dashed border-line p-10 text-center text-ink2">No sections — the Games page will just show all games.</p>}
    </div>
  );
}
