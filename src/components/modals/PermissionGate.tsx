"use client";
import { useState } from "react";
import { Camera, Mic, ShieldCheck } from "lucide-react";
import { Button } from "@/components/buttons/Button";

/**
 * Consent screen shown BEFORE any camera/mic access. Nothing is activated until the player
 * presses Allow. A manual alternative is always offered.
 */
export function PermissionGate({ kind, onGranted, onSkip, skipLabel = "Play without it" }: { kind: "mic" | "camera"; onGranted: () => void; onSkip: () => void; skipLabel?: string }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const Icon = kind === "mic" ? Mic : Camera;
  const request = async () => {
    setBusy(true); setErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === "mic" ? { audio: true } : { video: { facingMode: "user" } });
      s.getTracks().forEach((t) => t.stop());
      onGranted();
    } catch {
      setErr(`We couldn't access your ${kind === "mic" ? "microphone" : "camera"}. You can still play with the manual option.`);
    } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto grid max-w-sm place-items-center rounded-card bg-soft p-6 text-center">
      <span className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-white shadow-card"><Icon className="h-7 w-7" aria-hidden /></span>
      <h3 className="text-[20px] font-extrabold">{kind === "mic" ? "Microphone needed" : "Camera needed"}</h3>
      <p className="mt-1.5 text-[14.5px] text-ink2">
        {kind === "mic" ? "This round listens to your voice to score it." : "This round shows your face with a fun filter."} It is processed on your device and never uploaded or recorded to a server.
      </p>
      <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink2"><ShieldCheck className="h-4 w-4" aria-hidden /> Only active while this round is open</p>
      {err && <p role="alert" className="mt-3 text-[13.5px] font-semibold text-[#D6343C]">{err}</p>}
      <div className="mt-5 grid w-full gap-2">
        <Button onClick={request} loading={busy} full>Allow {kind === "mic" ? "microphone" : "camera"}</Button>
        <Button variant="ghost" onClick={onSkip} full>{skipLabel}</Button>
      </div>
    </div>
  );
}
