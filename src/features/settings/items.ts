import { Accessibility, Bell, Code2, Flag, KeyRound, LifeBuoy, MessageSquare, Palette, Shield, User, Volume2, type LucideIcon } from "lucide-react";

/** Settings hub entries (order matters). `slug` is the URL: /settings/<slug>. */
export type SettingsItem = { slug: string; label: string; sub: string; Icon: LucideIcon; tint: string };
export const SETTINGS_ITEMS: SettingsItem[] = [
  { slug: "account", label: "Account", sub: "Email, identity, password", Icon: KeyRound, tint: "#E4EEFF" },
  { slug: "profile", label: "Profile", sub: "Picture, name, bio, badges", Icon: User, tint: "#D9FAF6" },
  { slug: "privacy", label: "Privacy", sub: "Who can see you and invite you", Icon: Shield, tint: "#EEE8FF" },
  { slug: "notifications", label: "Notifications", sub: "What we tell you about", Icon: Bell, tint: "#FFEEDB" },
  { slug: "sound", label: "Sound", sub: "Effects, volume, haptics", Icon: Volume2, tint: "#FFE4E6" },
  { slug: "appearance", label: "Appearance", sub: "Accent colour, background, motion", Icon: Palette, tint: "#FFF6CC" },
  { slug: "accessibility", label: "Accessibility", sub: "Larger text, high contrast", Icon: Accessibility, tint: "#E4EEFF" },
  { slug: "help", label: "Help and support", sub: "FAQ, contact, privacy policy", Icon: LifeBuoy, tint: "#D9FAF6" },
  { slug: "developer", label: "About the developer", sub: "The story behind POKIPLAY", Icon: Code2, tint: "#EEE8FF" },
  { slug: "feedback", label: "Feedback", sub: "Tell us what you think", Icon: MessageSquare, tint: "#FFF6CC" },
  { slug: "report", label: "Report a problem", sub: "A player, a bug or content", Icon: Flag, tint: "#FFE4E6" },
];
