import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-colors motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:pointer-events-none",
          {
            "bg-brand text-white hover:bg-brand-pressed disabled:bg-sand disabled:text-pebble": variant === "default",
            "border border-line bg-paper text-ink hover:bg-mist disabled:bg-mist disabled:text-pebble":
              variant === "outline",
            "text-slate hover:bg-mist disabled:text-pebble": variant === "ghost",
            "bg-short text-white hover:bg-sick disabled:bg-sand disabled:text-pebble":
              variant === "destructive",
          },
          {
            "h-10 px-3.5 text-sm [@media(pointer:coarse)]:h-11": size === "sm",
            "h-11 px-5 text-button": size === "md",
            "h-12 px-6 text-base": size === "lg",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
