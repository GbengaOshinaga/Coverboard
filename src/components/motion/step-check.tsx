"use client";

// After React Bits' Stepper (https://reactbits.dev): the tick on a finished
// step draws itself in. Same technique as the original (animate the stroke's
// dash offset with the Web Animations API), with our own path in place of its
// Hugeicons tick. Skipped under reduced motion.

import { useLayoutEffect, useRef } from "react";

export function StepCheck({ className }: { className?: string }) {
  const ref = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const path = ref.current;
    if (!path || typeof path.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    path.animate([{ strokeDashoffset: 24 }, { strokeDashoffset: 0 }], {
      duration: 360,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  }, []);

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <path
        ref={ref}
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={24}
      />
    </svg>
  );
}
