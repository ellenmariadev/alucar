import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusBadgeTone = "success" | "progress" | "warning" | "danger" | "neutral";

const toneClasses: Record<StatusBadgeTone, { badge: string; dot: string }> = {
  success: {
    badge: "border-primary/30 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  progress: {
    badge: "border-info/30 bg-info/10 text-info",
    dot: "animate-pulse bg-info",
  },
  warning: {
    badge: "border-warning/30 bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  danger: {
    badge: "border-error/30 bg-error/10 text-error",
    dot: "bg-error",
  },
  neutral: {
    badge: "border-white-20 bg-white/5 text-neutral",
    dot: "bg-neutral",
  },
};

interface StatusBadgeProps {
  tone: StatusBadgeTone;
  children: ReactNode;
  className?: string;
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-full border px-2 text-[0.625rem] font-medium leading-none tracking-wide whitespace-nowrap",
        toneClasses[tone].badge,
        className,
      )}
    >
      <span
        className={cn("size-1.5 shrink-0 rounded-full", toneClasses[tone].dot)}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}
