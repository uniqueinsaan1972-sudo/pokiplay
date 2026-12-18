"use client";
import { MotionConfig } from "framer-motion";
import { useApp } from "@/lib/store";

export function MotionRoot({ children }: { children: React.ReactNode }) {
  const { settings } = useApp();
  return <MotionConfig reducedMotion={settings.reduceMotion ? "always" : "user"}>{children}</MotionConfig>;
}
