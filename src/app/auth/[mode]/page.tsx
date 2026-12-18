"use client";
import { notFound, useParams } from "next/navigation";
import { AuthFlow, type Mode } from "@/features/authentication/AuthFlow";

const MODES = ["login", "signup", "forgot", "verify", "setup"];
export default function AuthPage() {
  const { mode } = useParams<{ mode: string }>();
  if (!MODES.includes(mode)) notFound();
  return <AuthFlow mode={mode as Mode} />;
}
