import React from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

/**
 * Fixed top scroll progress indicator spanning full viewport width.
 * Uses GPU-composited scaleX transform for smooth zero-jank updates.
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const prefersReducedMotion = useReducedMotion();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3.5px] bg-[var(--color-sand-200)]/70"
    >
      <motion.div
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress,
        }}
        className="h-full w-full origin-left bg-gradient-to-r from-[var(--color-sage-700)] via-[var(--color-ocean-700)] to-[var(--color-accent-primary)]"
      />
    </div>
  );
};
