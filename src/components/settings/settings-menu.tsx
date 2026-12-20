"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { id: string; title: string };

/**
 * Links to each section on the page. It lists the sections that are actually
 * there, as which ones show depends on the person's role and team. Beside the
 * column on wide screens, a row under the top bar on smaller ones.
 */
export function SettingsMenu() {
  const [items, setItems] = useState<Item[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const row = useRef<HTMLUListElement>(null);
  // Whether the row has links out of sight on either side.
  const [more, setMore] = useState({ left: false, right: false });
  // A section near the end can't reach the top, so the one picked stays marked
  // until the page moves from where the jump left it: "pending" until the jump
  // has happened, then that scroll position. Any scroll counts, whether by
  // wheel, touch, keys or dragging the scrollbar.
  const picked = useRef<"pending" | number | null>(null);
  const pick = useCallback((id: string) => {
    picked.current = "pending";
    setCurrent(id);
    // The jump happens after the click; note where it landed.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const scroller = document.getElementById(id)?.closest("main")?.parentElement;
        picked.current = scroller ? scroller.scrollTop : null;
      })
    );
  }, []);

  // After every render of the page: sections appear as its data loads.
  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>("section[data-settings-section]")].map((s) => ({
      id: s.id,
      title: s.dataset.settingsSection ?? "",
    }));
    if (found.map((f) => f.id).join() === items.map((i) => i.id).join()) return;
    setItems(found);
    // A link straight to a section that wasn't there when the page opened.
    const wanted = window.location.hash.slice(1);
    if (wanted && found.some((f) => f.id === wanted) && !items.some((i) => i.id === wanted)) {
      document.getElementById(wanted)?.scrollIntoView();
      pick(wanted);
    }
  });

  useEffect(() => {
    if (items.length === 0) return;
    const mark = () => {
      if (picked.current === "pending") return;
      const sections = items.map((i) => document.getElementById(i.id)).filter((s) => s !== null);
      const scroller = sections[0]?.closest("main")?.parentElement;
      if (!scroller) return;
      if (picked.current !== null) {
        if (Math.abs(scroller.scrollTop - picked.current) < 2) return;
        picked.current = null;
      }
      // Where a jump puts a heading, just below the bars.
      const top =
        scroller.getBoundingClientRect().top +
        (parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0) +
        (parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0);
      const height = scroller.getBoundingClientRect().bottom - top;
      const scrolled = scroller.scrollTop;
      const range = scroller.scrollHeight - scroller.clientHeight;
      // The current section is the last to pass a line a third of the way down.
      // The line starts at the top, and drops to the bottom as the page runs out
      // so that the last sections, which can't reach the top, get their turn.
      const ending = range > 0 ? height * (1 - (range - scrolled) / Math.min(range, height * (2 / 3))) : 0;
      const line = top + Math.max(Math.min(height / 3, scrolled), ending);
      const passed = sections.filter((s) => s.getBoundingClientRect().top <= line + 1);
      setCurrent((passed.at(-1) ?? sections[0]).id);
    };
    mark();
    // The page scrolls inside the shell, not the window, hence capture.
    window.addEventListener("scroll", mark, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", mark, { capture: true });
  }, [items]);

  // Keep the current link in view in the row, without moving the page.
  useEffect(() => {
    const ul = row.current;
    const link = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && link) ul.scrollTo({ left: link.offsetLeft - ul.clientWidth / 2 + link.offsetWidth / 2 });
  }, [current]);

  const checkRow = useCallback(() => {
    const ul = row.current;
    if (!ul) return;
    const left = ul.scrollLeft > 4;
    const right = ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);

  useEffect(() => {
    checkRow();
    window.addEventListener("resize", checkRow);
    return () => window.removeEventListener("resize", checkRow);
  }, [items, checkRow]);

  return (
    <nav
      aria-label="Settings sections"
      // Until the other sections load, there's nowhere to jump to.
      hidden={items.length < 2}
      className="sticky top-14 z-10 -mx-4 mb-6 border-b border-line bg-paper md:top-16 md:-mx-6 lg:-mx-8 xl:top-24 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mx-0 xl:mb-0 xl:self-start xl:border-b-0 short-screen:static"
    >
      <ul
        ref={row}
        onScroll={checkRow}
        className="relative flex scroll-px-14 gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:px-6 lg:px-8 xl:flex-col xl:overflow-visible xl:p-0"
      >
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              aria-current={current === i.id ? "location" : undefined}
              onClick={() => pick(i.id)}
              className={cn(
                "flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand xl:min-h-10",
                current === i.id ? "bg-brand-wash text-brand-pressed" : "text-slate hover:bg-mist"
              )}
            >
              {i.title}
            </a>
          </li>
        ))}
      </ul>
      {more.left && <MoreButton side="left" row={row} />}
      {more.right && <MoreButton side="right" row={row} />}
    </nav>
  );
}

/**
 * Fades the edge of the row and scrolls it along, to show there are more links.
 * Keyboards and screen readers already reach every link, so they skip it.
 */
function MoreButton({ side, row }: { side: "left" | "right"; row: React.RefObject<HTMLUListElement | null> }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onClick={() => {
        const ul = row.current;
        ul?.scrollBy({ left: ul.clientWidth * (side === "left" ? -0.6 : 0.6), behavior: "smooth" });
      }}
      className={cn(
        "absolute inset-y-0 flex w-14 items-center from-paper from-60% to-transparent text-slate xl:hidden",
        side === "left" ? "left-0 justify-start bg-gradient-to-r pl-3" : "right-0 justify-end bg-gradient-to-l pr-3"
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
