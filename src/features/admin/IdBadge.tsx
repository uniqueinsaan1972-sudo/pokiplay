import React from "react";
import { BadgeCheck } from "lucide-react";
import type { IdentityStatus } from "@/lib/moderation";
import { Badge, type Tone } from "./ui";

const TONE: Record<IdentityStatus, Tone> = { verified: "brand", pending: "orange", rejected: "coral", unverified: "gray" };
export const IdBadge = ({ s }: { s: IdentityStatus }) => <Badge tone={TONE[s]}>{s === "verified" && <BadgeCheck className="h-3.5 w-3.5" aria-hidden />}{s[0].toUpperCase() + s.slice(1)}</Badge>;
