"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";

// Immersive layout: no tab bar during gameplay and results.
export default function PlayLayout({ children }: { children: React.ReactNode }) {
  const { ready, user } = useApp();
  const router = useRouter();
  useEffect(() => { if (ready && !user) router.replace("/auth/login"); }, [ready, user, router]);
  if (!ready || !user) return <div className="grid min-h-dvh place-items-center" aria-busy><div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-ink" /></div>;
  return <>{children}</>;
}
