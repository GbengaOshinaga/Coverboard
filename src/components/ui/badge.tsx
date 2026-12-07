import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline" | "success" | "warning" | "error";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-caption",
        {
          "bg-sand text-slate": variant === "default",
          "border border-line text-slate": variant === "outline",
          "bg-available-wash text-available": variant === "success",
          "bg-rest-wash text-rest": variant === "warning",
          "bg-short-wash text-short": variant === "error",
        },
        className
      )}
      {...props}
    />
  );
}
