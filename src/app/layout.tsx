import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/noto-color-emoji/emoji-400.css";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { Toaster } from "@/components/modals/Toaster";
import { BanGate } from "@/components/modals/BanGate";
import { MotionRoot } from "@/components/animations/MotionRoot";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const DESCRIPTION = "Social party games to play with friends: rooms, challenges and 17 creative mini-games. Play. Laugh. Repeat.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "POKIPLAY — Play. Laugh. Repeat.", template: "%s · POKIPLAY" },
  description: DESCRIPTION,
  applicationName: "POKIPLAY",
  appleWebApp: { capable: true, title: "POKIPLAY", statusBarStyle: "default" },
  openGraph: { type: "website", siteName: "POKIPLAY", title: "POKIPLAY — Play. Laugh. Repeat.", description: DESCRIPTION, images: [{ url: "/og.png", width: 1200, height: 630, alt: "POKIPLAY — Play. Laugh. Repeat." }] },
  twitter: { card: "summary_large_image", title: "POKIPLAY — Play. Laugh. Repeat.", description: DESCRIPTION, images: ["/og.png"] },
};
export const viewport: Viewport = { themeColor: "#17D4C0", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <MotionRoot>{children}</MotionRoot>
          <Toaster />
          <BanGate />
        </AppProvider>
      </body>
    </html>
  );
}
