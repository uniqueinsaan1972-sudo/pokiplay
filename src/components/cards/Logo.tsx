import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * POKIPLAY brand assets — the ONLY file that draws the logo, mascot and wordmark.
 * Swap the brand later by editing this file (+ /public/icons, src/app/icon.svg). Source art lives in /brand.
 *
 *  <LogoMark/>  app icon: aqua tile + Poki's head (works down to 16px)
 *  <Mascot/>    Poki, full body, with expression ("mood")
 *  <Wordmark/>  outlined POKIPLAY lettering (colour = currentColor, no font dependency)
 *  <Logo/>      LogoMark + Wordmark lockup
 */
const INK = "#17191D", AQUA = "#17D4C0", PINK = "#FFB3C1", CORAL = "#FF6B72", YELLOW = "#FFD60A", SHADE = "#D9ECEA";
const S = { stroke: INK, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/* ---------- shared pieces (400×400 design grid) ---------- */
function Ears() {
  return (
    <>
      <path d="M80 172Q56 36 132 42Q172 60 192 112Z" fill="#fff" {...S} strokeWidth={8} />
      <path d="M320 172Q344 36 268 42Q228 60 208 112Z" fill="#fff" {...S} strokeWidth={8} />
      <path d="M98 150Q82 72 128 68Q152 80 166 114Z" fill={PINK} />
      <path d="M302 150Q318 72 272 68Q248 80 234 114Z" fill={PINK} />
    </>
  );
}
const Buttons = () => (
  <>
    <circle cx="186" cy="130" r="11" fill={YELLOW} {...S} strokeWidth={4.5} />
    <circle cx="216" cy="118" r="11" fill={CORAL} {...S} strokeWidth={4.5} />
  </>
);
const Whiskers = () => <path d="M60 232L30 224M60 248L28 252M340 232L370 224M340 248L372 252" fill="none" {...S} strokeWidth={5} />;
const Nose = () => <path d="M190 236Q200 232 210 236Q205 246 200 246Q195 246 190 236Z" fill={CORAL} {...S} strokeWidth={3.5} />;
const Omega = () => <path d="M178 254Q189 270 200 256Q211 270 222 254" fill="none" {...S} strokeWidth={6} />;
const Cheeks = () => (
  <>
    <ellipse cx="92" cy="250" rx="24" ry="13" fill={PINK} />
    <ellipse cx="308" cy="250" rx="24" ry="13" fill={PINK} />
  </>
);
const Eye = ({ x, y }: { x: number; y: number }) => (
  <>
    <ellipse cx={x} cy={y} rx="14" ry="18" fill={INK} />
    <circle cx={x - 5} cy={y - 7} r="5.2" fill="#fff" />
    <circle cx={x + 5} cy={y + 8} r="2.5" fill="#fff" />
  </>
);
const Arc = ({ x, y }: { x: number; y: number }) => <path d={`M${x - 19} ${y + 8}Q${x} ${y - 22} ${x + 19} ${y + 8}`} fill="none" {...S} strokeWidth={8} />;
const Gt = ({ x, y }: { x: number; y: number }) => <path d={`M${x - 17} ${y - 14}L${x + 13} ${y}L${x - 17} ${y + 14}`} fill="none" {...S} strokeWidth={8} />;
const Lt = ({ x, y }: { x: number; y: number }) => <path d={`M${x + 17} ${y - 14}L${x - 13} ${y}L${x + 17} ${y + 14}`} fill="none" {...S} strokeWidth={8} />;
const Sleepy = ({ x, y }: { x: number; y: number }) => <path d={`M${x - 19} ${y - 4}Q${x} ${y + 16} ${x + 19} ${y - 4}`} fill="none" {...S} strokeWidth={8} />;
const Heart = ({ x, y }: { x: number; y: number }) => <path transform={`translate(${x} ${y}) scale(1.5)`} d="M0 18C-30 -4 -22 -28 -7 -24C-2 -22 0 -17 0 -15C0 -17 2 -22 7 -24C22 -28 30 -4 0 18Z" fill={CORAL} {...S} strokeWidth={4} />;
const Drop = ({ x, y }: { x: number; y: number }) => <path transform={`translate(${x} ${y})`} d="M0 -17Q15 6 0 15Q-15 6 0 -17Z" fill={AQUA} {...S} strokeWidth={4} />;
const Sparkle = ({ x, y, s = 20 }: { x: number; y: number; s?: number }) => (
  <path transform={`translate(${x} ${y})`} d={`M0 ${-s}Q${s * 0.18} ${-s * 0.18} ${s} 0Q${s * 0.18} ${s * 0.18} 0 ${s}Q${-s * 0.18} ${s * 0.18} ${-s} 0Q${-s * 0.18} ${-s * 0.18} 0 ${-s}Z`} fill={YELLOW} {...S} strokeWidth={4.5} />
);
const Tongue = () => (
  <>
    <Omega />
    <path d="M204 262Q203 292 219 287Q232 281 224 260Z" fill={PINK} {...S} strokeWidth={4.5} />
  </>
);
const OpenMouth = () => (
  <>
    <path d="M176 250H224Q224 292 200 292Q176 292 176 250Z" fill={INK} />
    <path d="M188 284Q200 262 212 284Q206 292 200 292Q194 292 188 284Z" fill={CORAL} />
  </>
);
const Shades = () => (
  <>
    <rect x="92" y="190" width="86" height="54" rx="24" fill={INK} />
    <rect x="222" y="190" width="86" height="54" rx="24" fill={INK} />
    <rect x="174" y="204" width="52" height="10" rx="5" fill={INK} />
    <path d="M106 208L124 201M236 208L254 201" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
  </>
);

export type Mood = "wink" | "blush" | "cool" | "heart" | "lol" | "sleepy";

function Face({ mood }: { mood: Mood }) {
  switch (mood) {
    case "wink": return <><Eye x={140} y={215} /><Gt x={262} y={215} /><Nose /><Tongue /><Cheeks /><Sparkle x={66} y={98} /></>;
    case "blush": return <><Arc x={140} y={218} /><Arc x={260} y={218} /><Nose /><Omega /><Cheeks /></>;
    case "cool": return <><Shades /><Nose /><path d="M180 262Q204 276 228 258" fill="none" {...S} strokeWidth={6} /><Sparkle x={336} y={86} /><Sparkle x={60} y={128} s={13} /></>;
    case "heart": return <><Heart x={140} y={208} /><Heart x={260} y={208} /><Nose /><OpenMouth /><Cheeks /></>;
    case "lol": return <><Gt x={140} y={214} /><Lt x={260} y={214} /><Nose /><OpenMouth /><Cheeks /><Drop x={98} y={252} /><Drop x={302} y={252} /></>;
    case "sleepy": return <><Sleepy x={140} y={218} /><Sleepy x={260} y={218} /><Nose /><Omega /><Cheeks />
      <path d="M296 92H326L296 124H328" fill="none" {...S} strokeWidth={7} /><path d="M336 62H356L336 84H358" fill="none" {...S} strokeWidth={6} /></>;
  }
}

/* ---------- Poki, full body ---------- */
export function Mascot({ mood = "wink", size = 160, className, title = "Poki, the POKIPLAY mascot" }: { mood?: Mood; size?: number; className?: string; title?: string }) {
  const id = "pk" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size * (350 / 410)} viewBox="10 20 410 350" className={className} role="img" aria-label={title}>
      <ellipse cx="200" cy="352" rx="120" ry="10" fill="rgba(23,25,29,.09)" />
      <path d="M330 306Q408 304 388 226" fill="none" stroke={INK} strokeWidth={38} strokeLinecap="round" />
      <path d="M330 306Q408 304 388 226" fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" />
      <Ears />
      <defs><clipPath id={id}><ellipse cx="200" cy="218" rx="150" ry="128" /></clipPath></defs>
      <ellipse cx="148" cy="336" rx="34" ry="19" fill="#fff" {...S} strokeWidth={7} />
      <ellipse cx="252" cy="336" rx="34" ry="19" fill="#fff" {...S} strokeWidth={7} />
      <ellipse cx="200" cy="218" rx="150" ry="128" fill="#fff" />
      <g clipPath={`url(#${id})`}><path d="M40 290Q200 335 360 290V360H40Z" fill={SHADE} /></g>
      <ellipse cx="200" cy="218" rx="150" ry="128" fill="none" {...S} strokeWidth={8} />
      <Buttons /><Whiskers /><Face mood={mood} />
    </svg>
  );
}

/* ---------- App icon: tile + head ---------- */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" className={className} role="img" aria-label="POKIPLAY">
      <rect width="400" height="400" rx="116" fill={AQUA} />
      <g transform="translate(200 214) scale(.88) translate(-200 -200)">
        <Ears />
        <ellipse cx="200" cy="218" rx="150" ry="128" fill="#fff" {...S} strokeWidth={10} />
        <Buttons />
        <Arc x={140} y={222} /><Arc x={260} y={222} /><Nose /><Omega /><Cheeks />
      </g>
    </svg>
  );
}

/* ---------- Wordmark ---------- */
export function Wordmark({ height = 20, className }: { height?: number; className?: string }) {
  return (
    <svg height={height} viewBox="0 0 246 40" className={className} role="img" aria-label="POKIPLAY" style={{ width: "auto" }}>
      <g fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
        <path transform="translate(3.75 3.75)" d="M0 32.5V0H9a11 11 0 0 1 0 22H0" />
        <rect transform="translate(36.75 3.75)" width="25" height="32.5" rx="12.5" />
        <path transform="translate(74.25 3.75)" d="M0 0V32.5M17 0L0 18M5.5 12.5L18 32.5" />
        <path transform="translate(105.25 3.75)" d="M0 0V32.5" />
        <path transform="translate(118.25 3.75)" d="M0 32.5V0H9a11 11 0 0 1 0 22H0" />
        <path transform="translate(150.75 3.75)" d="M0 0V32.5H17" />
        <path transform="translate(180.25 3.75)" d="M0 32.5L13 0L26 32.5M5.5 22H20.5" />
        <path transform="translate(218.75 3.75)" d="M0 0L11.5 16L23 0M11.5 16V32.5" />
      </g>
    </svg>
  );
}

export function Logo({ size = 36, className, text = true }: { size?: number; className?: string; text?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-3 text-ink", className)}>
      <LogoMark size={size} />
      {text && <Wordmark height={Math.round(size * 0.5)} />}
    </span>
  );
}
