import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled group of settings: one bordered card of rows. */
export function SettingsSection({
  id,
  title,
  action,
  note,
  danger,
  children,
}: {
  /** The address its menu link jumps to. */
  id: string;
  title: string;
  action?: ReactNode;
  note?: ReactNode;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} data-settings-section={title} className="scroll-mt-20 space-y-3 xl:scroll-mt-8">
      <div className="flex min-h-7 items-center justify-between gap-4">
        <h2 className="text-title text-ink">{title}</h2>
        {action}
      </div>
      {note && <p className="max-w-[60ch] text-sm text-stone">{note}</p>}
      {/* Not overflow-hidden: the "?" notes open past the edge of the card. */}
      <div className={cn("divide-y divide-line rounded-lg border bg-paper", danger ? "border-short/30" : "border-line")}>
        {children}
      </div>
    </section>
  );
}

/**
 * One setting: what it is on the left, what you do about it on the right.
 * On a phone the control goes underneath, unless it's `compact` (a switch, a
 * short field), which stays beside the text.
 */
export function SettingsRow({
  title,
  htmlFor,
  description,
  compact,
  nested,
  below,
  children,
}: {
  title: ReactNode;
  /** The control's id, when there's just one to label. */
  htmlFor?: string;
  description?: ReactNode;
  compact?: boolean;
  /** Belongs to the row above, such as the limit under a switch. */
  nested?: boolean;
  /** Full width under the row: a warning, a confirmation or a table. */
  below?: ReactNode;
  children?: ReactNode;
}) {
  const titleClass = "block text-[15px] font-semibold leading-[1.45] text-ink";
  return (
    <div
      className={cn(
        "p-4 first:rounded-t-[11px] last:rounded-b-[11px] sm:px-6 sm:py-[18px]",
        nested && "bg-mist"
      )}
    >
      <div
        className={cn(
          "flex",
          compact ? "items-center gap-4 sm:gap-10" : "flex-col gap-3 sm:flex-row sm:items-center sm:gap-10"
        )}
      >
        <div className="min-w-0 flex-1 space-y-[3px]">
          {htmlFor ? (
            <label htmlFor={htmlFor} className={titleClass}>
              {title}
            </label>
          ) : (
            <h3 className={titleClass}>{title}</h3>
          )}
          {description && <div className="max-w-[60ch] text-sm leading-normal text-stone">{description}</div>}
        </div>
        {children && (
          <div
            className={cn(
              "flex items-center gap-2",
              compact ? "shrink-0 justify-end" : "flex-wrap sm:w-80 sm:shrink-0 sm:justify-end"
            )}
          >
            {children}
          </div>
        )}
      </div>
      {below && <div className="mt-4">{below}</div>}
    </div>
  );
}
