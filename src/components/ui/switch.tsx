import { cn } from "@/lib/utils";

/** An on/off setting that saves straight away. `label` is read out, not shown: the row names it. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-12 shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className={cn("h-7 w-12 rounded-full p-[3px] transition-colors", checked ? "bg-brand" : "bg-pebble")}>
        <span
          className={cn(
            "block h-[22px] w-[22px] rounded-full bg-paper transition-transform motion-reduce:transition-none",
            checked && "translate-x-5"
          )}
        />
      </span>
    </button>
  );
}
