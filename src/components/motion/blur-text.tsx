"use client";

// After React Bits' Blur Text (https://reactbits.dev): words come into focus
// one after another. A small rebuild of its default "blur" effect only, so it
// plays once on load and stays out of the way. Screen readers get the plain
// sentence; under reduced motion the text simply appears.

import { MotionConfig, motion } from "motion/react";
import { Fragment } from "react";

export function BlurText({
  text,
  className,
  delay = 0,
  stagger = 0.06,
}: {
  text: string;
  className?: string;
  /** Seconds before the first word starts. */
  delay?: number;
  /** Seconds between words. */
  stagger?: number;
}) {
  const words = text.split(" ");
  return (
    <MotionConfig reducedMotion="user">
      <span className={className}>
        <span className="sr-only">{text}</span>
        <span aria-hidden>
          {words.map((word, i) => (
            <Fragment key={i}>
              <motion.span
                className="motion-fallback inline-block will-change-[filter,transform]"
                initial={{ opacity: 0, filter: "blur(8px)", y: 8 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: delay + i * stagger,
                  ease: [0.25, 0.46, 0.45, 0.94],
                }}
              >
                {word}
              </motion.span>
              {i < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </span>
      </span>
    </MotionConfig>
  );
}
