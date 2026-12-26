"use client";

import { motion } from "motion/react";
import { useTravelerlyTheme } from "./theme-provider";

/**
 * Motion card reveal per spec: fade and rise 12px, 250ms, 60ms stagger, once only.
 * Renders plain content immediately when animations are off or reduced motion is set.
 */
export function MotionReveal({
  children,
  index = 0,
  className,
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  const { shouldAnimate } = useTravelerlyTheme();

  if (!shouldAnimate) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.25,
        delay: Math.min(index, 6) * 0.06,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
