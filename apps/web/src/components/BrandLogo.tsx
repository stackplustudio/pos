import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "inverse" | "mark";
  showPosTag?: boolean;
  className?: string;
  priority?: boolean;
}

export function BrandLogo({
  variant = "light",
  showPosTag = true,
  className,
  priority = false,
}: BrandLogoProps) {
  if (variant === "mark") {
    return (
      <Image
        src="/images/stackplus-mark-blue.png"
        alt="StackPlus POS"
        width={32}
        height={32}
        fetchPriority={priority ? "high" : undefined}
        className={cn("size-8 shrink-0 object-contain", className)}
      />
    );
  }

  const src =
    variant === "inverse"
      ? "/images/stackplus-wordmark-white.png"
      : "/images/stackplus-wordmark-blue.png";

  return (
    <span className={cn("inline-flex items-center gap-2 shrink-0", className)}>
      <Image
        src={src}
        alt="StackPlus"
        width={900}
        height={164}
        fetchPriority={priority ? "high" : undefined}
        className="h-7 w-auto object-contain"
      />
      {showPosTag && (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-wide uppercase",
            variant === "inverse"
              ? "bg-white/12 text-brand-ink-on-inverse"
              : "bg-brand-primary-soft text-brand-primary-dark"
          )}
        >
          POS
        </span>
      )}
    </span>
  );
}
