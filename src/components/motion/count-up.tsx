"use client";

// After React Bits' Count Up (https://reactbits.dev), written from scratch
// on motion so no copied code (or its licence) comes with it. The page opens
// with the real number, as the server renders it, and never counts from 0:
// counting on load made a number shown first drop and climb back. It counts
// only when the number changes while the page is open, from the old number
// to the new. Reduced motion: no count.

import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";

const fmt = new Intl.NumberFormat("en-GB");

/** Writes into React's own text node, so React's later updates still land. */
function show(el: HTMLElement, n: number) {
  if (el.firstChild) el.firstChild.nodeValue = fmt.format(n);
  else el.textContent = fmt.format(n);
}

export default function CountUp({
  to,
  duration = 0.8,
  className,
}: {
  to: number;
  /** Seconds. */
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  /** The number on screen. */
  const shown = useRef(to);

  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    if (!el || from === to) return;
    if (reduce) {
      shown.current = to;
      show(el, to);
      return;
    }
    // React has already written the new number; start from the old one.
    show(el, from);
    const controls = animate(from, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        shown.current = Math.round(v);
        show(el, shown.current);
      },
    });
    return () => controls.stop();
  }, [to, duration, reduce]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden>
        {fmt.format(to)}
      </span>
      <span className="sr-only">{fmt.format(to)}</span>
    </span>
  );
}
