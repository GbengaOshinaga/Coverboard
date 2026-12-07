import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  /** Consecutive options with the same `group` are shown under that heading. */
  options: { value: string; label: string; group?: string }[];
  placeholder?: string;
}

type Option = SelectProps["options"][number];

/** Splits options into runs of the same group, keeping their order. */
function groupRuns(options: Option[]): { group?: string; options: Option[] }[] {
  const runs: { group?: string; options: Option[] }[] = [];
  for (const option of options) {
    const last = runs[runs.length - 1];
    if (last && last.group === option.group) last.options.push(option);
    else runs.push({ group: option.group, options: [option] });
  }
  return runs;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, options, placeholder, ...props }, ref) => {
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
        <select
          ref={ref}
          id={id}
          className={cn(
            "flex h-11 w-full rounded-md border border-line bg-paper px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand disabled:cursor-not-allowed disabled:bg-mist disabled:text-pebble",
            error && "border-short focus:border-short focus:ring-short",
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {groupRuns(options).map((run, i) =>
            run.group ? (
              <optgroup key={`${run.group}-${i}`} label={run.group}>
                {run.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ) : (
              run.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))
            )
          )}
        </select>
        {error && <p className="text-sm text-short">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };
