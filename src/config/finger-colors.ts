/** Finger Picker: every player gets one of these colours (random order each game). */
export const FINGER_COLORS = [
  { hex: "#FF4D5E", name: "Red" }, { hex: "#22C55E", name: "Green" }, { hex: "#3B82F6", name: "Blue" }, { hex: "#FFD60A", name: "Yellow" },
  { hex: "#8B5CF6", name: "Purple" }, { hex: "#FF8A1F", name: "Orange" }, { hex: "#FF5FB5", name: "Pink" }, { hex: "#14D8C6", name: "Aqua" },
] as const;
export const shuffled = <T,>(a: readonly T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
