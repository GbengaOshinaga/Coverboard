"use client";

// After React Bits' Count Up (https://reactbits.dev), written from scratch
// on motion so no copied code (or its licence) comes with it. The server
// renders the real number, so it's right even if JavaScript never runs.
// It counts up from 0 only if the number hasn't been seen yet; once the real
// number is showing it stays, so it never drops to 0 and climbs back. A later
// change counts from the old number to the new. Reduced motion: no count.

import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";

const fmt = new Intl.NumberFormat("en-GB");

const subscribe = () => () => {};

/**
 * Whether the server's number is already on screen. The motion-fallback rule
 * in globals.css hides it until the page is interactive, but the dashboard
 * streams in after a loading skeleton, often once that's over, and a slow
 * page shows it after 1.5s anyway. Either way it's visible.
 */
function alreadyShowing(el: HTMLElement) {
  return getComputedStyle(el).opacity !== "0";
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
  // True only while hydrating the server's HTML; a component created on the
  // client (after navigating here) hasn't been painted, so it can count from 0.
  const hydrating = useSyncExternalStore(subscribe, () => false, () => true);
  const fromServer = useRef(hydrating);
  /** The number on screen, once this component has decided what to show. */
  const shown = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let from = shown.current;
    if (from === null) from = fromServer.current && alreadyShowing(el) ? to : 0;
    if (reduce || from === to) {
      shown.current = to;
      el.textContent = fmt.format(to);
      return;
    }
    shown.current = from;
    el.textContent = fmt.format(from);
    const controls = animate(from, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        shown.current = Math.round(v);
        el.textContent = fmt.format(shown.current);
      },
    });
    return () => controls.stop();
  }, [to, duration, reduce]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden className="motion-fallback">
        {fmt.format(to)}
      </span>
      <span className="sr-only">{fmt.format(to)}</span>
    </span>
  );
}
