"use client";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/layout/AppShell";
import { SETTINGS_ITEMS } from "@/features/settings/items";
import * as S from "@/features/settings/sections";

const SECTIONS: Record<string, ComponentType> = {
  account: S.AccountSection, profile: S.ProfileSection, privacy: S.PrivacySection, notifications: S.NotificationsSection,
  sound: S.SoundSection, appearance: S.AppearanceSection, accessibility: S.AccessibilitySection, help: S.HelpSection,
  developer: S.DeveloperSection, feedback: S.FeedbackSection, report: S.ReportSection,
};

// One settings section per page (Account, Privacy, Sound, …)
export default function SettingsSectionPage({ params }: { params: { section: string } }) {
  const item = SETTINGS_ITEMS.find((i) => i.slug === params.section);
  const Section = SECTIONS[params.section];
  if (!item || !Section) notFound();
  return (
    <div className={params.section === "developer" ? "mx-auto max-w-3xl" : "mx-auto max-w-2xl"}>
      <PageHeading title={item.label} sub={params.section === "developer" ? undefined : item.sub} back />
      <Section />
    </div>
  );
}
