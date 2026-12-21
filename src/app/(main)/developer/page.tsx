"use client";
import { PageHeading } from "@/components/layout/AppShell";
import { DeveloperContent } from "@/features/developer/DeveloperContent";

// About the developer (also available inside Settings → About the developer)
export default function DeveloperPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading title="About the developer" back />
      <DeveloperContent />
    </div>
  );
}
