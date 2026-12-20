"use client";
import React, { useRef, useState } from "react";
import { Download, KeyRound, RotateCcw, ShieldAlert, Upload } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { Field, inputCls } from "@/components/cards/ui";
import { hasPasscode, resetPasscode, setPasscode, usesSupabase, verifyPasscode } from "@/lib/admin-auth";
import { importOverrides, readOverrides, resetAllOverrides } from "@/lib/content";
import { logAudit, resetModerationData } from "@/lib/moderation";
import { toast } from "@/lib/toast";
import { Card, PageTitle } from "@/features/admin/ui";
import { download } from "@/features/admin/util";

export default function AdminSettings() {
  const sb = usesSupabase(); const [cur, setCur] = useState(""); const [n1, setN1] = useState(""); const [n2, setN2] = useState(""); const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const change = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (hasPasscode() && !(await verifyPasscode(cur))) return setErr("Current passcode is wrong.");
    if (n1.length < 6) return setErr("Use at least 6 characters."); if (n1 !== n2) return setErr("The new passcodes don't match.");
    await setPasscode(n1); logAudit("Changed admin passcode", "admin"); toast("Passcode changed", "🔑"); setCur(""); setN1(""); setN2("");
  };
  return (
    <div className="max-w-3xl">
      <PageTitle title="Settings" sub="Security, backups and demo data." />
      <div className="space-y-5">
        <Card title="Security notes"><div className="flex gap-3 text-[14px] leading-relaxed"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-orange" aria-hidden />
          <p>{sb ? "Supabase is configured: admins sign in with email + password and must have role = 'admin' in the profiles table. Make sure the row-level-security policies in supabase/schema.sql are applied, otherwise the database will still accept writes from anyone." : "Demo mode: this panel is protected by a passcode that lives in this browser. That keeps casual visitors out, but anyone who can open dev tools can bypass it, and all data (users, bans, content) is stored only in this browser. Add your Supabase keys and apply supabase/schema.sql for real, server-enforced admin access."}</p></div></Card>
        {!sb && <Card title="Change passcode"><form onSubmit={change} className="space-y-3">
          {hasPasscode() && <Field label="Current passcode"><input className={inputCls} type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></Field>}
          <Field label="New passcode"><input className={inputCls} type="password" value={n1} onChange={(e) => setN1(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Repeat new passcode"><input className={inputCls} type="password" value={n2} onChange={(e) => setN2(e.target.value)} autoComplete="new-password" /></Field>
          {err && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">{err}</p>}
          <Button type="submit" icon={<KeyRound className="h-4 w-4" />}>Update passcode</Button></form></Card>}
        <Card title="Backup game content"><p className="mb-3 text-[14px] text-ink2">Download everything you've customised as JSON, or restore from a file. Invalid lists in an import are skipped.</p>
          <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const r = importOverrides(await f.text()); r.ok ? (logAudit("Imported content", "all", `${r.applied.length} applied`), toast(`Imported ${r.applied.length}, skipped ${r.skipped.length}`, "📥")) : toast("Not valid JSON", "⚠️"); e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2"><Button variant="soft" icon={<Download className="h-4 w-4" />} onClick={() => download("pokiplay-content.json", JSON.stringify(readOverrides(), null, 2), "application/json")}>Export</Button><Button variant="soft" icon={<Upload className="h-4 w-4" />} onClick={() => file.current?.click()}>Import</Button></div></Card>
        <Card title="Reset"><div className="flex flex-wrap gap-2">
          <Button variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={() => { if (confirm("Restore ALL game content to the built-in defaults?")) { resetAllOverrides(); logAudit("Reset all content", "all"); toast("All content restored", "↩️"); } }}>Reset all game content</Button>
          <Button variant="soft" icon={<RotateCcw className="h-4 w-4" />} onClick={() => { if (confirm("Reset users, bans and the audit log to the demo data?")) { resetModerationData(); toast("Demo users restored", "↩️"); } }}>Reset demo users & log</Button>
          {!sb && <Button variant="danger" onClick={() => { if (confirm("Remove the admin passcode? You'll create a new one next time.")) { resetPasscode(); location.href = "/admin"; } }}>Forget passcode</Button>}</div></Card>
      </div>
    </div>
  );
}
