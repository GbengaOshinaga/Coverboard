import { cn, getInitials } from "@/lib/utils";

// Neutral on purpose: in the app, colour is kept for status.
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center shrink-0 rounded-full bg-sand text-slate font-semibold",
        {
          "h-7 w-7 text-xs": size === "sm",
          "h-9 w-9 text-sm": size === "md",
          "h-12 w-12 text-base": size === "lg",
        },
        className
      )}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
