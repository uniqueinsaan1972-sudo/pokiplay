"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { Field, inputCls } from "@/components/cards/ui";
import { Logo } from "@/components/cards/Logo";
import { Avatar } from "@/components/cards/Avatar";
import { ACCENTS, AVATAR_COLORS, AVATAR_EMOJIS } from "@/config/theme";
import { offerSavePassword, sendReset, signIn, signUp } from "@/lib/auth";
import { usernameAvailable } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import type { AvatarSpec } from "@/types";
import { cn } from "@/lib/utils";

// PAGE 03 — Authentication: login · signup · forgot · verify · setup
export type Mode = "login" | "signup" | "forgot" | "verify" | "setup";
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function Shell({ title, sub, children, back }: { title: string; sub: string; children: React.ReactNode; back?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-5 safe-top">
      <div className="flex h-11 items-center justify-between">
        {back ? <Link href={back} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full bg-surface"><ArrowLeft className="h-5 w-5" /></Link> : <Logo size={34} />}
      </div>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mt-8 flex-1">
        <h1 className="text-[36px] font-extrabold leading-[1.08]">{title}</h1>
        <p className="mb-7 mt-2 text-[16px] text-ink2">{sub}</p>
        {children}
      </motion.div>
    </main>
  );
}

function Pw({ value, onChange, label = "Password", error, auto = "current-password" }: { value: string; onChange: (v: string) => void; label?: string; error?: string; auto?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error}>
      <div className="relative">
        <input className={cn(inputCls, "pr-12")} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} name="password" id="password" autoComplete={auto} placeholder="••••••••" />
        <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink2 hover:bg-white">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
      </div>
    </Field>
  );
}

export function AuthFlow({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { login, guest, user, updateUser } = useApp();
  const [email, setEmail] = useState(() => (typeof window !== "undefined" ? sessionStorage.getItem("pp.email") || "" : ""));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [banMsg, setBanMsg] = useState("");
  useEffect(() => { try { const m = sessionStorage.getItem("pokiplay.banmsg"); if (m) { setBanMsg(m); sessionStorage.removeItem("pokiplay.banmsg"); } } catch { /* ignore */ } }, []);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [avatar, setAvatar] = useState<AvatarSpec>({ emoji: "😎", color: "brand" });
  const [name2, setName2] = useState(user?.username ?? "");

  useEffect(() => { if (mode === "verify") router.replace(user ? "/home" : "/auth/signup"); }, [mode, router, user]);

  const go = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };

  if (mode === "login")
    return (
      <Shell title="Welcome back" sub="Log in to jump into your next game night.">
        <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault();
          const er: Record<string, string> = {};
          if (!emailOk(email)) er.email = "Enter a valid email address.";
          if (password.length < 6) er.password = "Password must be at least 6 characters.";
          setErr(er); if (Object.keys(er).length) return;
          go(async () => { const r = await signIn(email, password); if (!r.ok) return setErr({ form: r.error }); login({ username: r.username, email: email.trim().toLowerCase(), authId: r.authId }); void offerSavePassword(email.trim().toLowerCase(), password, r.username); router.replace("/home"); });
        }}>
          <Field label="Email" error={err.email}><input className={inputCls} name="email" id="email" type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          <Pw value={password} onChange={setPassword} error={err.password} />
          {banMsg && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">🚫 Your account has been suspended. {banMsg}</p>}
          {err.form && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">{err.form}</p>}
          <div className="text-right"><Link href="/auth/forgot" className="text-[14px] font-bold text-ink2 hover:text-ink">Forgot password?</Link></div>
          <Button type="submit" size="lg" full loading={busy}>Log in</Button>
        </form>
        <div className="my-5 flex items-center gap-3 text-[13px] font-semibold text-ink2"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <Button variant="soft" size="lg" full onClick={() => { guest(); router.replace("/home"); }}>Continue as guest</Button>
        <p className="mt-6 text-center text-[15px] text-ink2">New here? <Link href="/auth/signup" className="font-extrabold text-ink underline decoration-accent decoration-4 underline-offset-4">Create account</Link></p>
        {!isSupabaseConfigured && <p className="mt-6 rounded-2xl bg-soft px-4 py-3 text-center text-[12.5px] text-ink2">Demo Mode: accounts are stored on this device. Add Supabase keys to go live.</p>}
      </Shell>
    );

  if (mode === "signup")
    return (
      <Shell title="Create your account" sub="Takes less than a minute." back="/auth/login">
        <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault();
          const er: Record<string, string> = {};
          if (username.trim().length < 3) er.username = "Pick a username with 3+ characters.";
          if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) er.username = "Letters, numbers and _ only.";
          if (!emailOk(email)) er.email = "Enter a valid email address.";
          if (password.length < 8) er.password = "Use at least 8 characters.";
          if (!terms) er.terms = "Please accept the Terms and Privacy Policy.";
          setErr(er); if (Object.keys(er).length) return;
          go(async () => { const r = await signUp(email, username.trim(), password); if (!r.ok) return setErr({ form: r.error }); login({ username: r.username, email: email.trim().toLowerCase(), authId: r.authId }); void offerSavePassword(email.trim().toLowerCase(), password, r.username); router.replace("/auth/setup"); });
        }}>
          <Field label="Username" error={err.username}><input className={inputCls} name="nickname" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="nickname" autoCapitalize="none" placeholder="coolplayer" maxLength={16} /></Field>
          <Field label="Email" error={err.email}><input className={inputCls} name="email" id="email" type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          <Pw value={password} onChange={setPassword} error={err.password} auto="new-password" />
          <label className="flex items-start gap-3 text-[14px] text-ink2">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#17191D]" />
            <span>I agree to the <Link href="/about#terms" className="font-bold text-ink underline">Terms of Service</Link> and <Link href="/about#privacy" className="font-bold text-ink underline">Privacy Policy</Link>.</span>
          </label>
          {err.terms && <p role="alert" className="text-[13px] font-semibold text-[#D6343C]">{err.terms}</p>}
          {err.form && <p role="alert" className="rounded-2xl bg-coral-tint px-4 py-3 text-[14px] font-semibold text-[#B8262E]">{err.form}</p>}
          <Button type="submit" size="lg" full loading={busy}>Sign up</Button>
        </form>
        <p className="mt-6 text-center text-[15px] text-ink2">Have an account? <Link href="/auth/login" className="font-extrabold text-ink underline decoration-accent decoration-4 underline-offset-4">Log in</Link></p>
      </Shell>
    );

  if (mode === "forgot")
    return (
      <Shell title="Forgot password?" sub="Enter your email and we'll send a reset link." back="/auth/login">
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="s" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="grid place-items-center rounded-card bg-soft p-8 text-center">
              <span className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-brand"><MailCheck className="h-8 w-8" /></span>
              <h2 className="text-[22px] font-extrabold">Check your inbox</h2>
              <p className="mt-1 text-[14.5px] text-ink2">If an account exists for {email}, a reset link is on its way.</p>
              <Link href="/auth/login" className="mt-5 font-extrabold underline">Back to login</Link>
            </motion.div>
          ) : (
            <motion.form key="f" className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); if (!emailOk(email)) return setErr({ email: "Enter a valid email address." }); setErr({}); go(async () => { await sendReset(email); setSent(true); }); }}>
              <Field label="Email" error={err.email}><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></Field>
              <Button type="submit" size="lg" full loading={busy}>Send reset link</Button>
            </motion.form>
          )}
        </AnimatePresence>
      </Shell>
    );

  if (mode === "verify") return null; // email codes are switched off: accounts are ready straight away

  // setup
  return (
    <Shell title="Set up your profile" sub="Pick an avatar and confirm your username.">
      <div className="mb-6 grid place-items-center"><motion.div key={avatar.emoji + avatar.color} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}><Avatar avatar={avatar} size={112} ring /></motion.div></div>
      <div className="mb-4 grid grid-cols-8 gap-2" role="radiogroup" aria-label="Avatar emoji">
        {AVATAR_EMOJIS.map((e) => <button key={e} role="radio" aria-checked={avatar.emoji === e} aria-label={e} onClick={() => setAvatar({ ...avatar, emoji: e })} className={cn("emoji grid aspect-square place-items-center rounded-2xl text-[22px] transition active:scale-90", avatar.emoji === e ? "bg-ink/10 ring-2 ring-ink" : "bg-surface")}>{e}</button>)}
      </div>
      <div className="mb-6 flex justify-center gap-3" role="radiogroup" aria-label="Avatar colour">
        {AVATAR_COLORS.map((c) => <button key={c} role="radio" aria-checked={avatar.color === c} aria-label={c} onClick={() => setAvatar({ ...avatar, color: c })} className={cn("h-9 w-9 rounded-full transition active:scale-90", avatar.color === c && "ring-2 ring-ink ring-offset-2")} style={{ background: ACCENTS[c].solid }} />)}
      </div>
      <Field label="Username" error={err.name2}><input className={inputCls} value={name2} onChange={(e) => { setName2(e.target.value); setErr({}); }} maxLength={16} autoCapitalize="none" /></Field>
      <Button size="lg" full className="mt-6" disabled={name2.trim().length < 3} onClick={() => go(async () => { const n = name2.trim(); if (n !== user?.username && !/^[a-zA-Z0-9_]{3,16}$/.test(n)) return setErr({ name2: "Letters, numbers and _ only (3 to 16)." }); if (n.toLowerCase() !== (user?.username ?? "").toLowerCase() && !(await usernameAvailable(n))) return setErr({ name2: "That username is already taken." }); updateUser({ username: n, avatar }); router.replace("/home"); })}>Start playing</Button>
    </Shell>
  );
}
