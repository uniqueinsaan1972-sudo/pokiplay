"use client";
import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { BadgeIcon } from "@/components/cards/BadgeIcon";
import { BADGES_DEFAULT, METRICS, TIERS, TIER_IDS, type BadgeDef, type Tier } from "@/config/badges";
import { GAMES } from "@/config/games";
import { getContent, resetOverride, setOverride, useContent, validate } from "@/lib/content";
import { logAudit } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge, Card, PageTitle, smallInput } from "@/features/admin/ui";

const SYMBOLS = ["🎮", "🏆", "🔥", "⚡", "🧭", "💯", "🎤", "🌍", "🎯", "🚀", "🕹️", "👑", "💎", "🎖️", "🦁", "⭐", "🎉", "🧠", "🎭", "😂", "🦊", "🐉", "🌈", "🍀"];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28);
const Label = ({ children }: { children: React.ReactNode }) => <span className="mb-1 block text-[12.5px] font-extrabold text-ink2">{children}</span>;

export default function BadgesAdmin() {
  const stored = useContent().badges;
  const [draft, setDraft] = useState<BadgeDef[]>(stored);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => { setDraft(stored); }, [stored]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(stored), [draft, stored]);
  const valid = validate("badges", draft);

  const patch = (id: string, p: Partial<BadgeDef>) => setDraft((d) => d.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const add = () => {
    let id = "new-badge", n = 1; while (draft.some((b) => b.id === id)) id = `new-badge-${++n}`;
    const b: BadgeDef = { id, name: "New badge", symbol: "⭐", tier: "rookie", level: 1, mission: "Play 5 games", metric: "played", target: 5, reward: "", bonus: 0, enabled: true };
    setDraft([...draft, b]); setOpenId(id);
  };
  const save = () => { if (!valid) { toast("Fix the highlighted problems first", "⚠️"); return; } setOverride("badges", draft); logAudit("Edited badges", "badges", `${draft.length} badges`); toast("Badges saved — live now", "🏅"); };
  const reset = () => { if (confirm("Restore the default badges? Your changes will be lost.")) { resetOverride("badges"); setDraft(BADGES_DEFAULT); logAudit("Reset badges", "badges", ""); toast("Defaults restored", "↩️"); } };
  const problems = (b: BadgeDef) => !validate("badges", [b]) ? "Check name (2–24), mission (4–120), target, and the game if the mission needs one." : "";

  return (
    <div>
      <PageTitle title="Badges" sub="Create badges and the mission that earns them. Players get a badge automatically when they complete its mission, and can show one on their profile picture." action={
        <div className="flex gap-2"><Button size="sm" variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>Defaults</Button><Button size="sm" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={add}>Add badge</Button>
          <Button size="sm" icon={<Save className="h-4 w-4" />} disabled={!dirty || !valid} onClick={save}>Save changes</Button></div>} />
      {dirty && <p className="mb-3 rounded-2xl bg-orange-tint p-3 text-[13.5px] font-semibold text-[#a8530a]">You have unsaved changes{!valid && " — some badges still have problems"}.</p>}
      <ul className="space-y-3">
        {draft.map((b) => {
          const open = openId === b.id, m = METRICS.find((x) => x.id === b.metric)!, bad = problems(b);
          return (
            <li key={b.id}><Card className={cn(!b.enabled && "opacity-60", bad && "border-[#FF6B72]")}>
              <button className="flex w-full items-center gap-4 text-left" onClick={() => setOpenId(open ? null : b.id)} aria-expanded={open}>
                <BadgeIcon def={b} size={56} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-extrabold">{b.name}</span><span className="block truncate text-[13px] text-ink2">{b.mission} · {TIERS[b.tier].label} {b.level}</span></span>
                {!b.enabled && <Badge>Hidden</Badge>}{bad && <Badge tone="coral">Fix</Badge>}
                <Badge tone="brand">{b.target} {m.unit}</Badge>
              </button>
              {open && (
                <div className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-2">
                  <label><Label>Name</Label><input className={smallInput} maxLength={24} value={b.name} onChange={(e) => patch(b.id, { name: e.target.value })} /></label>
                  <label><Label>Badge ID (can't change after saving a game)</Label><input className={smallInput} value={b.id} disabled={stored.some((s) => s.id === b.id)} onChange={(e) => { const id = slug(e.target.value); setDraft((d) => d.map((x) => (x.id === b.id ? { ...x, id } : x))); setOpenId(id); }} /></label>
                  <div className="md:col-span-2"><Label>Symbol</Label>
                    <div className="flex flex-wrap items-center gap-1.5">{SYMBOLS.map((s) => <button key={s} aria-label={`Use ${s}`} onClick={() => patch(b.id, { symbol: s })} className={cn("emoji grid h-10 w-10 place-items-center rounded-xl text-[20px]", b.symbol === s ? "bg-ink/10 ring-2 ring-ink" : "bg-surface")}>{s}</button>)}
                      <input aria-label="Custom symbol" className={cn(smallInput, "w-24")} maxLength={8} value={b.symbol} onChange={(e) => patch(b.id, { symbol: e.target.value })} placeholder="emoji" /></div></div>
                  <label><Label>Tier (colour)</Label><select className={smallInput} value={b.tier} onChange={(e) => patch(b.id, { tier: e.target.value as Tier })}>{TIER_IDS.map((t) => <option key={t} value={t}>{TIERS[t].label}</option>)}</select></label>
                  <label><Label>Level (1–9, shown on the badge)</Label><input type="number" min={1} max={9} className={smallInput} value={b.level} onChange={(e) => patch(b.id, { level: Math.round(+e.target.value) || 1 })} /></label>
                  <label className="md:col-span-2"><Label>Mission text players see</Label><input className={smallInput} maxLength={120} value={b.mission} onChange={(e) => patch(b.id, { mission: e.target.value })} placeholder="e.g. Win Reaction Race 3 times" /></label>
                  <label><Label>What counts</Label><select className={smallInput} value={b.metric} onChange={(e) => patch(b.id, { metric: e.target.value as BadgeDef["metric"], gameId: METRICS.find((x) => x.id === e.target.value)?.needsGame ? b.gameId ?? GAMES[0].id : undefined })}>{METRICS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
                  {m.needsGame ? <label><Label>Which game</Label><select className={smallInput} value={b.gameId ?? ""} onChange={(e) => patch(b.id, { gameId: e.target.value })}>{GAMES.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label> : <span />}
                  <label><Label>Target ({m.unit})</Label><input type="number" min={1} className={smallInput} value={b.target} onChange={(e) => patch(b.id, { target: Math.max(1, Math.round(+e.target.value) || 1) })} /></label>
                  <label><Label>Bonus points when earned</Label><input type="number" min={0} max={10000} className={smallInput} value={b.bonus} onChange={(e) => patch(b.id, { bonus: Math.max(0, Math.round(+e.target.value) || 0) })} /></label>
                  <label className="md:col-span-2"><Label>Prize text (shown to players)</Label><input className={smallInput} maxLength={60} value={b.reward} onChange={(e) => patch(b.id, { reward: e.target.value })} placeholder="e.g. Unlocks the Gold frame" /></label>
                  <div className="flex items-center justify-between md:col-span-2">
                    <label className="flex items-center gap-2 text-[14px] font-bold"><input type="checkbox" className="h-5 w-5 accent-[#17191D]" checked={b.enabled} onChange={(e) => patch(b.id, { enabled: e.target.checked })} />Visible to players</label>
                    <Button size="sm" variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => { if (confirm(`Delete "${b.name}"? Players who earned it will lose it.`)) { setDraft(draft.filter((x) => x.id !== b.id)); setOpenId(null); } }}>Delete</Button>
                  </div>
                  {bad && <p role="alert" className="rounded-2xl bg-coral-tint p-3 text-[13px] font-semibold text-[#B8262E] md:col-span-2">{bad}</p>}
                </div>
              )}
            </Card></li>
          );
        })}
      </ul>
      {draft.length === 0 && <p className="rounded-[24px] border border-dashed border-line p-10 text-center text-ink2">No badges. Add one to give players something to earn.</p>}
      <p className="mt-4 text-[13px] text-ink2">Badges are awarded when a player finishes a game or opens their profile. {getContent().badges.length} saved · tier colours: {TIER_IDS.map((t) => TIERS[t].label).join(", ")}.</p>
    </div>
  );
}
