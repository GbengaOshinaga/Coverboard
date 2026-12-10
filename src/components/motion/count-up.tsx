"use client";

// After React Bits' Count Up (https://reactbits.dev), written from scratch
// on motion so no copied code (or its licence) comes with it. The server
// renders the real number, so it's right even if JavaScript never runs; the
// count from 0 starts once the page is interactive. Reduced motion: no count.

import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";

const fmt = new Intl.NumberFormat("en-GB");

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

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce || to === 0) return;
    el.textContent = fmt.format(0);
    const controls = animate(0, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        el.textContent = fmt.format(Math.round(v));
      },
    });
    return () => {
      controls.stop();
      el.textContent = fmt.format(to);
    };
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
