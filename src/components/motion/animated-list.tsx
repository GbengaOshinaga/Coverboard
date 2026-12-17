"use client";

// After React Bits' Animated List (https://reactbits.dev): rows slide in one
// after another. The original renders its own items with selection and
// keyboard handling; this keeps only the staggered entrance so our existing
// rows keep their markup: swap <ul> for <AnimatedList> and <li> for
// <AnimatedListItem>. Kept short (40ms apart, 200ms each) because these lists
// appear often.

import { MotionConfig, motion, type Variants } from "motion/react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const list: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.04 } },
};

const item: Variants = {
  hidden: { opacity: 0, x: -6 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.2, ease: "easeOut" } },
};

export function AnimatedList(props: ComponentProps<typeof motion.ul>) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.ul variants={list} initial="hidden" animate="shown" {...props} />
    </MotionConfig>
  );
}

export function AnimatedListItem({ className, ...props }: ComponentProps<typeof motion.li>) {
  return <motion.li variants={item} className={cn("motion-fallback", className)} {...props} />;
}
