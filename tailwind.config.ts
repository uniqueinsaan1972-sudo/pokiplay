import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17191D",
        ink2: "#777E89",
        line: "#E9EBEF",
        soft: "#F7F8FA",
        surface: "#F1F3F6",
        brand: { DEFAULT: "#17D4C0", dark: "#0FA898", tint: "#D9FAF6" },
        yellow: { DEFAULT: "#FFD60A", dark: "#E0B800", tint: "#FFF6CC" },
        blue: { DEFAULT: "#4388FF", tint: "#E4EEFF" },
        coral: { DEFAULT: "#FF6B72", tint: "#FFE6E8" },
        orange: { DEFAULT: "#FF9C43", tint: "#FFEEDB" },
        violet: { DEFAULT: "#9875FF", tint: "#EEE8FF" },
        aqua: { DEFAULT: "#45D9CE", tint: "#DAF8F5" },
        accent: "var(--accent)",
      },
      fontFamily: {
        heading: ['"Manrope Variable"', "Manrope", "system-ui", "sans-serif"],
        body: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: { card: "26px", cardm: "22px", btn: "16px" },
      boxShadow: {
        card: "0 1px 2px rgba(23,25,29,.04), 0 8px 24px rgba(23,25,29,.06)",
        lift: "0 2px 4px rgba(23,25,29,.05), 0 18px 40px rgba(23,25,29,.12)",
        glass: "0 10px 36px rgba(23,25,29,.10), inset 0 1px 0 rgba(255,255,255,.9)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        shake: {
          "0%,100%": { transform: "translateX(0)" },
          "20%,60%": { transform: "translateX(-8px)" },
          "40%,80%": { transform: "translateX(8px)" },
        },
        floaty: { "0%,100%": { transform: "translateY(0) rotate(var(--r,0deg))" }, "50%": { transform: "translateY(-8px) rotate(var(--r,0deg))" } },
        pop: { "0%": { transform: "scale(.6)", opacity: "0" }, "70%": { transform: "scale(1.08)" }, "100%": { transform: "scale(1)", opacity: "1" } },
      },
      animation: {
        shimmer: "shimmer 1.4s infinite",
        shake: "shake .4s ease",
        floaty: "floaty 5s ease-in-out infinite",
        pop: "pop .35s cubic-bezier(.2,.9,.3,1.3) both",
      },
    },
  },
  plugins: [],
};
export default config;
