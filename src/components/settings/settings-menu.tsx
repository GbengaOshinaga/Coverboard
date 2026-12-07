"use client";

import { useEffect, useRef, useState } from "react";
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
  // A section near the end can't reach the top, so the one picked stays marked
  // until the person scrolls.
  const picked = useRef(false);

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
      picked.current = true;
      setCurrent(wanted);
      document.getElementById(wanted)?.scrollIntoView();
    }
  });

  useEffect(() => {
    if (items.length === 0) return;
    const mark = () => {
      if (picked.current) return;
      const sections = items.map((i) => document.getElementById(i.id)).filter((s) => s !== null);
      const scroller = sections[0]?.closest("main")?.parentElement;
      const atEnd =
        scroller && scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      const passed = sections.filter((s) => s.getBoundingClientRect().top < 160);
      setCurrent((atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]))?.id ?? null);
    };
    const release = () => {
      picked.current = false;
    };
    mark();
    // The page scrolls inside the shell, not the window, hence capture.
    window.addEventListener("scroll", mark, { capture: true, passive: true });
    for (const e of ["wheel", "touchmove", "keydown", "pointerdown"]) window.addEventListener(e, release, { passive: true });
    return () => {
      window.removeEventListener("scroll", mark, { capture: true });
      for (const e of ["wheel", "touchmove", "keydown", "pointerdown"]) window.removeEventListener(e, release);
    };
  }, [items]);

  // Keep the current link in view in the row, without moving the page.
  useEffect(() => {
    const ul = row.current;
    const link = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && link) ul.scrollTo({ left: link.offsetLeft - ul.clientWidth / 2 + link.offsetWidth / 2 });
  }, [current]);

  return (
    <nav
      aria-label="Settings sections"
      // Staff only have one section, so there's nowhere to jump to.
      hidden={items.length < 2}
      className="sticky top-14 z-10 -mx-4 mb-6 border-b border-line bg-paper md:top-16 md:-mx-6 lg:-mx-8 xl:top-24 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mx-0 xl:mb-0 xl:self-start xl:border-b-0"
    >
      <ul
        ref={row}
        className="relative flex gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:px-6 lg:px-8 xl:flex-col xl:overflow-visible xl:p-0"
      >
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              aria-current={current === i.id ? "location" : undefined}
              onClick={() => {
                picked.current = true;
                setCurrent(i.id);
              }}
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
    </nav>
  );
}
