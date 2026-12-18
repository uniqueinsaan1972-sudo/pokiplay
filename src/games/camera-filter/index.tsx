"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCcw } from "lucide-react";
import { Button } from "@/components/buttons/Button";
import { PermissionGate } from "@/components/modals/PermissionGate";
import { Prompt, StarRating, TurnDone, useCountdown } from "@/games/shared";
import { ACCENTS } from "@/config/theme";
import { sfx } from "@/lib/sound";
import { cn, pick } from "@/lib/utils";
import type { GameMeta } from "@/types";
import type { GameCtx } from "@/games/types";

const FILTERS = [
  { id: "Noir", css: "grayscale(1) contrast(1.3)" }, { id: "Retro", css: "sepia(.8) saturate(1.4) hue-rotate(-10deg)" }, { id: "Neon", css: "saturate(2.4) hue-rotate(250deg) contrast(1.1)" },
  { id: "Pop", css: "saturate(2) contrast(1.25) brightness(1.1)" }, { id: "Dream", css: "blur(1.2px) brightness(1.15) saturate(1.3)" },
];
const FACES = ["Dramatic shock 😱", "Smug genius 😏", "Sleepy toddler 🥱", "Detective on a case 🕵️", "Soap-opera tears 😭", "Overly proud chef 👨‍🍳", "Surprised by a ghost 👻"];
const STICKERS = ["🕶️", "👑", "🎩", "🤡", "🐶", "🌈", "😈"];

export default function CameraFilter({ ctx, game }: { ctx: GameCtx; game: GameMeta }) {
  const c = ACCENTS[game.color];
  const [filter] = useState(() => pick(FILTERS));
  const [face] = useState(() => pick(FACES));
  const [step, setStep] = useState<"gate" | "cam" | "rate" | "manual" | "done">("gate");
  const [sticker, setSticker] = useState(STICKERS[0]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [pts, setPts] = useState(0);
  const [err, setErr] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => stop, []);

  const open = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setStep("cam");
    } catch { setErr("Camera unavailable — switch to acting it out."); setStep("manual"); }
  };
  useEffect(() => { if (step === "cam" && video.current && stream.current) { video.current.srcObject = stream.current; video.current.play().catch(() => {}); } }, [step]);

  const snap = () => {
    const v = video.current; if (!v) return;
    const cv = document.createElement("canvas"); cv.width = v.videoWidth || 640; cv.height = v.videoHeight || 480;
    const g = cv.getContext("2d")!; g.save(); g.translate(cv.width, 0); g.scale(-1, 1); g.filter = filter.css; g.drawImage(v, 0, 0, cv.width, cv.height); g.restore(); g.filter = "none";
    g.font = `${cv.height * 0.28}px "Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = "center"; g.fillText(sticker, cv.width / 2, cv.height * 0.3);
    setPhoto(cv.toDataURL("image/jpeg", 0.8)); stop(); setStep("rate"); sfx.pop();
  };
  const left = useCountdown(ctx, 20, step === "cam", snap);
  void left;

  const rate = (s: number) => { setPts(s * 2); ctx.award(ctx.player.id, s * 2, `${s}★`); setStep("done"); sfx.good(); };

  if (step === "done") return <TurnDone points={pts} onNext={ctx.finishTurn} last={ctx.turn + 1 >= ctx.totalTurns} emoji="📸" />;

  return (
    <div className="space-y-4">
      <Prompt tint={c.tint}>
        <p className="text-[13px] font-extrabold tracking-widest" style={{ color: c.deep }}>YOUR CHALLENGE</p>
        <h2 className="mt-1 text-[24px] font-extrabold leading-snug"><span className="emoji">{face.slice(-2)}</span> {face.slice(0, -2)}</h2>
        <p className="mt-1 text-[14px] text-ink2">Filter: <b className="text-ink">{filter.id}</b> · Pick a sticker below</p>
      </Prompt>

      {step === "gate" && <PermissionGate kind="camera" onGranted={open} onSkip={() => setStep("manual")} skipLabel="Act it out without camera" />}
      {step === "cam" && (
        <>
          <div className="relative overflow-hidden rounded-[32px] bg-ink shadow-lift" style={{ aspectRatio: "3/4" }}>
            <video ref={video} playsInline muted className="h-full w-full object-cover" style={{ transform: "scaleX(-1)", filter: filter.css }} aria-label="Camera preview" />
            <span className="emoji pointer-events-none absolute left-1/2 top-[8%] -translate-x-1/2 text-[88px] drop-shadow-lg" aria-hidden>{sticker}</span>
            <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-[13px] font-extrabold">{filter.id}</span>
          </div>
          <div className="flex justify-center gap-2" role="radiogroup" aria-label="Sticker">{STICKERS.map((s) => <button key={s} role="radio" aria-checked={sticker === s} onClick={() => setSticker(s)} className={cn("emoji grid h-12 w-12 place-items-center rounded-2xl text-[26px] active:scale-90", sticker === s ? "bg-ink/10 ring-2 ring-ink" : "bg-white shadow-card")}>{s}</button>)}</div>
          <Button size="lg" full icon={<Camera className="h-5 w-5" />} onClick={snap} style={{ background: c.solid, color: c.ink }}>Snap!</Button>
        </>
      )}
      {step === "rate" && photo && (
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="Your snapshot" className="w-full rounded-[28px] shadow-lift" />
          <div className="rounded-card bg-white p-4 shadow-card"><StarRating onRate={rate} /></div>
          <Button variant="ghost" full icon={<RefreshCcw className="h-4 w-4" />} onClick={() => { setPhoto(null); setStep("gate"); }}>Retake</Button>
        </div>
      )}
      {step === "manual" && (
        <div className="rounded-card bg-white p-5 shadow-card">
          {err && <p role="alert" className="mb-3 text-center text-[14px] font-semibold text-[#B8262E]">{err}</p>}
          <p className="mb-4 text-center text-[15px] text-ink2"><b className="text-ink">{ctx.player.name}</b>, act the challenge out live — then friends rate it.</p>
          <StarRating onRate={rate} />
        </div>
      )}
    </div>
  );
}
