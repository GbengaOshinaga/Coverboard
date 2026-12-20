"use client";

import { useEffect } from "react";

/**
 * Marks the page as interactive. Until it does, globals.css reveals anything
 * marked motion-fallback after a moment, so a page whose JavaScript fails or
 * is slow never leaves numbers, headlines or cards invisible. With
 * JavaScript off, the noscript style in the root layout shows them at once.
 */
export function MotionReady() {
  useEffect(() => {
    document.documentElement.setAttribute("data-motion-ready", "");
  }, []);
  return null;
}
