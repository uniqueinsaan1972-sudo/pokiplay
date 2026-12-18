import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/noto-color-emoji/emoji-400.css";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { Toaster } from "@/components/modals/Toaster";
import { MotionRoot } from "@/components/animations/MotionRoot";

export const metadata: Metadata = {
  title: "POKIPLAY — Play. Laugh. Repeat.",
  description: "Social party games to play with friends: rooms, challenges and 16 creative mini-games.",
  appleWebApp: { capable: true, title: "POKIPLAY", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <MotionRoot>{children}</MotionRoot>
          <Toaster />
        </AppProvider>
      </body>
    </html>
  );
}
