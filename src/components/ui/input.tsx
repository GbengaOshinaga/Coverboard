import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="space-y-1">
        {label && (
          <label
            htmlFor={id}
            className="block text-sm font-medium text-ink"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            "flex h-11 w-full rounded-md border border-line bg-paper px-3.5 py-2.5 text-base sm:text-sm placeholder:text-stone focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand disabled:cursor-not-allowed disabled:bg-mist disabled:text-pebble",
            error && "border-short focus:border-short focus:ring-short",
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-short">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
