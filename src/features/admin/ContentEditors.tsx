"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, Play, Plus, RotateCcw, Search, Square, Trash2, TriangleAlert, Undo2 } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { Toggle } from "@/components/cards/ui";
import * as D from "@/config/content-defaults";
import { DEFAULT_CONTENT, MIN, RULE_LIMITS, isOverridden, resetOverride, setOverride, useContent, type Content, type ContentKey } from "@/lib/content";
import { logAudit } from "@/lib/moderation";
import { parseTune, playTune } from "@/lib/tunes";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Badge, Card, smallInput } from "./ui";

/** Draft state for one content key: edit freely, validate on Save. */
function useDraft<K extends ContentKey>(key: K) {
  const stored = useContent()[key];
  const sig = JSON.stringify(stored);
  const [draft, setDraft] = useState<Content[K]>(stored);
  useEffect(() => { setDraft(JSON.parse(sig)); }, [sig]);
  const dirty = JSON.stringify(draft) !== sig;
  const save = () => {
    if (!setOverride(key, draft)) { toast("That change isn't valid — check the highlighted rows", "⚠️"); return false; }
    logAudit("Edited game content", String(key), "Saved"); toast("Saved — live in the game now", "✅"); return true;
  };
  const reset = () => { resetOverride(key); setDraft(DEFAULT_CONTENT[key]); logAudit("Reset game content", String(key), "Restored defaults"); toast("Restored defaults", "↩️"); };
  return { draft, setDraft, dirty, save, reset, stored, custom: isOverridden(key) };
}

function Frame({ title, hint, count, min, dirty, custom, canSave = true, onSave, onDiscard, onReset, children }: {
  title: string; hint?: string; count?: number; min?: number; dirty: boolean; custom: boolean; canSave?: boolean;
  onSave: () => void; onDiscard: () => void; onReset: () => void; children: React.ReactNode;
}) {
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="flex flex-wrap items-center gap-2 text-[17px] font-extrabold">{title}{count !== undefined && <Badge>{count} items</Badge>}{custom ? <Badge tone="blue">Customised</Badge> : <Badge tone="brand">Default</Badge>}{dirty && <Badge tone="orange">Unsaved</Badge>}</h3>
          {hint && <p className="mt-1 text-[13.5px] text-ink2">{hint}{min ? ` Keep at least ${min}.` : ""}</p>}</div>
        <div className="flex flex-wrap gap-2">
          {dirty && <Button size="sm" variant="soft" icon={<Undo2 className="h-4 w-4" />} onClick={onDiscard}>Discard</Button>}
          {custom && !dirty && <Button size="sm" variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={() => { if (confirm("Restore the built-in defaults for this list?")) onReset(); }}>Reset to default</Button>}
          <Button size="sm" disabled={!dirty || !canSave} onClick={onSave}>Save changes</Button>
        </div>
      </div>
      {children}
    </Card>
  );
}
const delBtn = "grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink2 transition hover:bg-coral-tint hover:text-[#B8262E] disabled:opacity-30 disabled:hover:bg-transparent";

/* ---------- plain text lists ---------- */
export function StringList({ k, title, hint, placeholder }: { k: "dares" | "relay" | "phrases" | "twisters" | "starters" | "faces" | "stickers" | "lines"; title: string; hint?: string; placeholder?: string }) {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft(k);
  const [v, setV] = useState(""); const [q, setQ] = useState(""); const [bulk, setBulk] = useState(false); const [bt, setBt] = useState("");
  const min = MIN[k] ?? 0;
  const list = draft as string[];
  const dups = useMemo(() => { const seen = new Set<string>(), d = new Set<string>(); list.forEach((x) => { const t = x.trim().toLowerCase(); seen.has(t) ? d.add(t) : seen.add(t); }); return d; }, [list]);
  const set = (a: string[]) => setDraft(a as Content[typeof k]);
  const add = () => { const t = v.trim(); if (!t) return; set([...list, t]); setV(""); };
  const empty = list.some((x) => !x.trim());
  return (
    <Frame title={title} hint={hint} count={list.length} min={min} dirty={dirty} custom={custom} canSave={!empty && list.length >= min} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <div className="flex gap-2"><input className={smallInput} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={placeholder ?? "Add a new item…"} aria-label={`Add to ${title}`} />
        <Button variant="dark" size="md" onClick={add} icon={<Plus className="h-4 w-4" />}>Add</Button>
        <button type="button" aria-label="Bulk add" title="Paste many (one per line)" onClick={() => setBulk(!bulk)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface hover:bg-[#e8ebf0]"><ClipboardPaste className="h-4 w-4" /></button></div>
      {bulk && <div className="mt-2"><textarea className={cn(smallInput, "h-28 py-2")} value={bt} onChange={(e) => setBt(e.target.value)} placeholder="One item per line" />
        <Button size="sm" className="mt-2" onClick={() => { const add = bt.split("\n").map((s) => s.trim()).filter(Boolean); if (add.length) { set([...list, ...add]); toast(`Added ${add.length}`, "➕"); } setBt(""); setBulk(false); }}>Add all lines</Button></div>}
      {list.length > 8 && <div className="relative mt-3"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" aria-hidden /><input className={cn(smallInput, "pl-9")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this list" aria-label="Search list" /></div>}
      <ul className="mt-3 space-y-2">
        {list.map((x, i) => (!q || x.toLowerCase().includes(q.toLowerCase())) && (
          <li key={i} className="flex items-center gap-2">
            <span className="w-7 shrink-0 text-right text-[12px] font-bold text-ink2">{i + 1}</span>
            <input className={cn(smallInput, (!x.trim() || dups.has(x.trim().toLowerCase())) && "border-coral")} value={x} onChange={(e) => set(list.map((y, j) => (j === i ? e.target.value : y)))} aria-label={`${title} ${i + 1}`} />
            <button className={delBtn} aria-label="Delete item" title={list.length <= min ? `Keep at least ${min}` : "Delete"} disabled={list.length <= min} onClick={() => set(list.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      {dups.size > 0 && <p className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-[#B8262E]"><TriangleAlert className="h-4 w-4" aria-hidden />Duplicate items are highlighted — remove them before saving is fine, but duplicates make games repetitive.</p>}
    </Frame>
  );
}

/* ---------- pair lists (emoji ↔ text) ---------- */
export function PairList({ k, title, hint, aLabel, bLabel, aClass }: { k: "puzzles" | "words" | "cats"; title: string; hint?: string; aLabel: string; bLabel: string; aClass?: string }) {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft(k);
  const list = draft as [string, string][]; const min = MIN[k] ?? 0;
  const set = (a: [string, string][]) => setDraft(a as Content[typeof k]);
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const add = () => { if (!a.trim() || !b.trim()) return toast("Fill in both boxes", "⚠️"); set([...list, [a.trim(), b.trim()]]); setA(""); setB(""); };
  const bad = list.some((p) => !p[0].trim() || !p[1].trim());
  return (
    <Frame title={title} hint={hint} count={list.length} min={min} dirty={dirty} custom={custom} canSave={!bad && list.length >= min} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2"><input className={cn(smallInput, aClass)} value={a} onChange={(e) => setA(e.target.value)} placeholder={aLabel} aria-label={aLabel} /><input className={smallInput} value={b} onChange={(e) => setB(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={bLabel} aria-label={bLabel} /><Button variant="dark" onClick={add} icon={<Plus className="h-4 w-4" />}>Add</Button></div>
      <ul className="mt-3 space-y-2">{list.map((p, i) => (
        <li key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
          <input className={cn(smallInput, aClass, !p[0].trim() && "border-coral")} value={p[0]} onChange={(e) => set(list.map((y, j) => (j === i ? [e.target.value, y[1]] : y)))} aria-label={`${aLabel} ${i + 1}`} />
          <input className={cn(smallInput, !p[1].trim() && "border-coral")} value={p[1]} onChange={(e) => set(list.map((y, j) => (j === i ? [y[0], e.target.value] : y)))} aria-label={`${bLabel} ${i + 1}`} />
          <button className={delBtn} aria-label="Delete item" disabled={list.length <= min} title={list.length <= min ? `Keep at least ${min}` : "Delete"} onClick={() => set(list.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
        </li>))}</ul>
    </Frame>
  );
}

/* ---------- riddles ---------- */
export function RiddleEditor() {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft("riddles");
  const list = draft; const min = MIN.riddles ?? 0;
  const upd = (i: number, p: Partial<D.Riddle>) => setDraft(list.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const ok = list.every((r) => r.emoji.trim() && r.a.length && r.hints.every((h) => h.trim())) && list.length >= min;
  return (
    <Frame title="Mystery riddles" hint="Each riddle has an emoji, accepted answers (comma-separated) and 3 hints from vague to obvious." count={list.length} min={min} dirty={dirty} custom={custom} canSave={ok} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <ul className="space-y-3">{list.map((r, i) => (
        <li key={i} className="rounded-2xl border border-line bg-soft p-3">
          <div className="flex gap-2"><input className={cn(smallInput, "emoji w-20 shrink-0 text-center text-[20px]")} value={r.emoji} onChange={(e) => upd(i, { emoji: e.target.value })} aria-label="Emoji" />
            <input className={smallInput} defaultValue={r.a.join(", ")} key={r.a.join("|")} onBlur={(e) => upd(i, { a: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Accepted answers: bed, a bed" aria-label="Accepted answers" />
            <button className={delBtn} aria-label="Delete riddle" disabled={list.length <= min} onClick={() => setDraft(list.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button></div>
          <div className="mt-2 grid gap-2 md:grid-cols-3">{[0, 1, 2].map((h) => <input key={h} className={cn(smallInput, !r.hints[h].trim() && "border-coral")} value={r.hints[h]} onChange={(e) => upd(i, { hints: r.hints.map((x, j) => (j === h ? e.target.value : x)) as D.Riddle["hints"] })} placeholder={`Hint ${h + 1}`} aria-label={`Hint ${h + 1}`} />)}</div>
        </li>))}</ul>
      <Button className="mt-3" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setDraft([...list, { emoji: "❓", a: [], hints: ["", "", ""] }])}>Add riddle</Button>
    </Frame>
  );
}

/* ---------- tunes (Reverse Audio) ---------- */
export function TuneEditor() {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft("tunes");
  const [rows, setRows] = useState<{ name: string; n: string }[]>(() => Object.entries(draft).map(([name, n]) => ({ name, n })));
  const sig = JSON.stringify(draft);
  const own = useRef(false);
  useEffect(() => { if (own.current) { own.current = false; return; } setRows(Object.entries(JSON.parse(sig) as Record<string, string>).map(([name, n]) => ({ name, n }))); }, [sig]);
  const push = (r: { name: string; n: string }[]) => { setRows(r); own.current = true; setDraft(Object.fromEntries(r.map((x) => [x.name.trim() || `(unnamed ${Math.random().toString(36).slice(2, 5)})`, x.n.trim()])) as Content["tunes"]); };
  const names = rows.map((r) => r.name.trim().toLowerCase());
  const dupName = (i: number) => !!rows[i].name.trim() && names.indexOf(names[i]) !== i;
  const valid = (n: string) => !!parseTune(n);
  const ok = rows.length >= (MIN.tunes ?? 0) && rows.every((r, i) => r.name.trim() && valid(r.n) && !dupName(i));
  const [playing, setPlaying] = useState<string>(""); const src = useRef<AudioBufferSourceNode | null>(null);
  const play = async (i: number, rev: boolean) => {
    src.current?.stop(); const id = `${i}${rev}`;
    if (playing === id) return setPlaying("");
    const s = await playTune(rows[i].n, rev); if (!s) return toast("Fix the notation first", "⚠️");
    src.current = s; setPlaying(id); s.onended = () => setPlaying((p) => (p === id ? "" : p));
  };
  useEffect(() => () => { try { src.current?.stop(); } catch { /* */ } }, []);
  return (
    <Frame title="Reverse Audio tunes" hint="Players hear each tune played backwards and guess the name. Notation: NOTE+OCTAVE:BEATS, e.g. C4:1 D4:1 F#4:.5 Bb3:2 (octaves 2–6, 3–80 notes)." count={rows.length} min={MIN.tunes} dirty={dirty} custom={custom} canSave={ok} onSave={save} onDiscard={() => { setDraft(stored); }} onReset={reset}>
      <ul className="space-y-3">{rows.map((r, i) => (
        <li key={i} className="rounded-2xl border border-line bg-soft p-3">
          <div className="flex gap-2"><input className={cn(smallInput, (!r.name.trim() || dupName(i)) && "border-coral")} value={r.name} onChange={(e) => push(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Tune name (what players must guess)" aria-label="Tune name" />
            <button className={delBtn} aria-label="Delete tune" disabled={rows.length <= (MIN.tunes ?? 0)} title={rows.length <= (MIN.tunes ?? 0) ? `Keep at least ${MIN.tunes}` : "Delete"} onClick={() => push(rows.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button></div>
          <textarea className={cn(smallInput, "mt-2 h-20 py-2 font-mono text-[13px]", !valid(r.n) && "border-coral")} value={r.n} onChange={(e) => push(rows.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)))} spellCheck={false} aria-label="Notes" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="soft" disabled={!valid(r.n)} onClick={() => play(i, false)} icon={playing === `${i}false` ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}>Forward</Button>
            <Button size="sm" variant="soft" disabled={!valid(r.n)} onClick={() => play(i, true)} icon={playing === `${i}true` ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}>Reversed</Button>
            {valid(r.n) ? <Badge tone="brand">{parseTune(r.n)!.length} notes</Badge> : <Badge tone="coral">Invalid notation</Badge>}
            {dupName(i) && <Badge tone="coral">Duplicate name</Badge>}
          </div>
        </li>))}</ul>
      <Button className="mt-3" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => push([...rows, { name: "", n: "C4:1 E4:1 G4:1 C5:2" }])}>Add tune</Button>
    </Frame>
  );
}

/* ---------- camera filters ---------- */
export function FilterEditor() {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft("filters");
  const list = draft;
  const okCss = (c: string) => typeof CSS !== "undefined" && CSS.supports("filter", c);
  const ok = list.length >= (MIN.filters ?? 0) && list.every((f) => f.id.trim() && okCss(f.css));
  return (
    <Frame title="Camera filters" hint="Name + a CSS filter value, e.g. grayscale(1) contrast(1.3) or hue-rotate(90deg) saturate(2)." count={list.length} min={MIN.filters} dirty={dirty} custom={custom} canSave={ok} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <ul className="space-y-2">{list.map((f, i) => (
        <li key={i} className="flex items-center gap-2">
          <span aria-hidden className="h-11 w-11 shrink-0 rounded-xl" style={{ background: "linear-gradient(135deg,#FF6B72,#FF9C43,#FFD60A,#45D9CE,#4388FF,#9875FF)", filter: okCss(f.css) ? f.css : "none" }} />
          <input className={cn(smallInput, "max-w-[9rem]", !f.id.trim() && "border-coral")} value={f.id} onChange={(e) => setDraft(list.map((x, j) => (j === i ? { ...x, id: e.target.value } : x)))} aria-label="Filter name" />
          <input className={cn(smallInput, "font-mono text-[13px]", !okCss(f.css) && "border-coral")} value={f.css} onChange={(e) => setDraft(list.map((x, j) => (j === i ? { ...x, css: e.target.value } : x)))} aria-label="CSS filter" />
          <button className={delBtn} aria-label="Delete filter" disabled={list.length <= (MIN.filters ?? 0)} onClick={() => setDraft(list.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
        </li>))}</ul>
      <Button className="mt-3" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setDraft([...list, { id: "New filter", css: "saturate(1.5)" }])}>Add filter</Button>
    </Frame>
  );
}

/* ---------- numbers ---------- */
const RULE_LABELS: Record<keyof typeof D.RULES_DEFAULT, string> = {
  clapEvery: "Clap on every multiple of", jumpEvery: "Jump on every multiple of", countSeconds: "Count & Action — seconds per turn", battleSeconds: "Number Battle — seconds per turn",
  chainSeconds: "Word Chain — seconds per word", decoderSeconds: "Emoji Decoder — seconds per turn", mysterySeconds: "Mystery — seconds per turn", rushSeconds: "Category Rush — seconds per turn", actSeconds: "Act & Guess — seconds per turn",
};
export function RulesEditor({ keys, title = "Rules & timers" }: { keys: (keyof typeof D.RULES_DEFAULT)[]; title?: string }) {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft("rules");
  const bad = (k: keyof typeof D.RULES_DEFAULT) => !(draft[k] >= RULE_LIMITS[k][0] && draft[k] <= RULE_LIMITS[k][1]);
  return (
    <Frame title={title} hint="Changes apply to the next game that starts." dirty={dirty} custom={custom} canSave={keys.every((k) => !bad(k))} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <div className="grid gap-3 sm:grid-cols-2">{keys.map((k) => (
        <label key={k} className="block"><span className="mb-1 block text-[13.5px] font-bold">{RULE_LABELS[k]}</span>
          <input type="number" inputMode="numeric" className={cn(smallInput, bad(k) && "border-coral")} min={RULE_LIMITS[k][0]} max={RULE_LIMITS[k][1]} value={Number.isFinite(draft[k]) ? draft[k] : ""} onChange={(e) => setDraft({ ...draft, [k]: e.target.value === "" ? NaN : Number(e.target.value) })} />
          <span className={cn("mt-1 block text-[12px]", bad(k) ? "font-bold text-[#B8262E]" : "text-ink2")}>Allowed {RULE_LIMITS[k][0]}–{RULE_LIMITS[k][1]}</span></label>
      ))}</div>
    </Frame>
  );
}

export function LettersEditor() {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft("letters");
  const ok = /^[A-Za-z]{5,26}$/.test(draft);
  return (
    <Frame title="Letters used" hint="Letters Category Rush can pick from (5–26 letters, no spaces). Leave out hard ones like Q, X, Z." dirty={dirty} custom={custom} canSave={ok} onSave={() => { setDraft(draft.toUpperCase() as never); setOverride("letters", draft.toUpperCase()) && (logAudit("Edited game content", "letters", "Saved"), toast("Saved — live in the game now", "✅")); }} onDiscard={() => setDraft(stored)} onReset={reset}>
      <input className={cn(smallInput, "font-mono tracking-[.2em]", !ok && "border-coral")} value={draft} onChange={(e) => setDraft(e.target.value.replace(/[^A-Za-z]/g, "").toUpperCase() as never)} aria-label="Letters" />
    </Frame>
  );
}

/* ---------- on/off sets (sounds, emotions) ---------- */
export function ToggleSet({ k, title, hint, items, minOn }: { k: "soundsOff" | "emotionsOff"; title: string; hint: string; items: { id: string; label: string }[]; minOn: number }) {
  const { draft, setDraft, dirty, save, reset, stored, custom } = useDraft(k);
  const off = draft as string[]; const on = items.length - off.length;
  return (
    <Frame title={title} hint={hint} dirty={dirty} custom={custom} canSave={on >= minOn} onSave={save} onDiscard={() => setDraft(stored)} onReset={reset}>
      <ul className="grid gap-2 sm:grid-cols-2">{items.map((it) => { const isOn = !off.includes(it.id); return (
        <li key={it.id} className="flex items-center justify-between rounded-2xl bg-soft px-4 py-2.5"><span className="font-bold">{it.label}</span>
          <Toggle label={it.label} checked={isOn} onChange={(v) => setDraft((v ? off.filter((x) => x !== it.id) : [...off, it.id]) as Content[typeof k])} /></li>); })}</ul>
      {on < minOn && <p className="mt-3 text-[13px] font-semibold text-[#B8262E]">Keep at least {minOn} switched on.</p>}
    </Frame>
  );
}
