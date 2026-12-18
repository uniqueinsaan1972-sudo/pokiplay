"use client";
import Link from "next/link";
import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sound";

type Variant = "primary" | "dark" | "soft" | "glass" | "ghost" | "danger" | "white";
type Size = "sm" | "md" | "lg";

export function buttonClasses(variant: Variant = "primary", size: Size = "md", full = false) {
  return cn(
    "relative inline-flex select-none items-center justify-center gap-2 font-heading font-extrabold",
    "transition-[transform,background-color,box-shadow,color,opacity] duration-200 ease-out",
    "active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 rounded-[16px]",
    size === "sm" && "h-10 px-4 text-[14px]",
    size === "md" && "h-12 px-5 text-[15px]",
    size === "lg" && "h-14 px-7 text-[17px] rounded-[18px]",
    full && "w-full",
    variant === "primary" && "bg-accent text-[color:var(--accent-ink)] shadow-[0_8px_20px_-6px_color-mix(in_srgb,var(--accent)_70%,transparent)] hover:brightness-95 hover:-translate-y-0.5",
    variant === "dark" && "bg-ink text-white hover:bg-[#2a2d33] hover:-translate-y-0.5",
    variant === "soft" && "bg-surface text-ink hover:bg-[#e8ebf0]",
    variant === "white" && "bg-white text-ink shadow-card hover:-translate-y-0.5",
    variant === "glass" && "glass text-ink hover:bg-white/90",
    variant === "ghost" && "text-ink2 hover:bg-surface hover:text-ink",
    variant === "danger" && "bg-coral-tint text-[#D6343C] hover:bg-[#ffd6d9]"
  );
}

type Common = { variant?: Variant; size?: Size; full?: boolean; loading?: boolean; icon?: React.ReactNode; className?: string; children?: React.ReactNode };

export function Button({ variant, size, full, loading, icon, className, children, onClick, ...rest }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      onClick={(e) => { sfx.tap(); onClick?.(e); }}
      disabled={rest.disabled || loading}
      className={cn(buttonClasses(variant, size, full), className)}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function LinkButton({ variant, size, full, icon, className, children, href, ...rest }: Common & { href: string } & Omit<React.ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} {...rest} className={cn(buttonClasses(variant, size, full), className)}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, children, className, ...rest }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-label={label}
      {...rest}
      className={cn("grid h-11 w-11 place-items-center rounded-full text-ink transition active:scale-90 hover:bg-surface", className)}
    >
      {children}
    </button>
  );
}
