"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

const TICKER_TEXT =
  "REVERSE REBUILT 101 ✦ ROUND 2 ✦ REVERSE ENGINEERING ✦ SHEBUILDS CHENNAI ✦";

/**
 * Adapted from React Bits ScrollVelocity: infinite brutalist marquee footer
 * whose pace subtly responds to scroll velocity and halts under reduced motion.
 */
export function FooterMarquee() {
  const prefersReducedMotion = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 350,
  });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 3], {
    clamp: false,
  });
  const directionFactor = useRef(1);

  useAnimationFrame((_, delta) => {
    if (prefersReducedMotion) return;

    const baseVelocity = -3.2; // percentage shift per second across half-track
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);

    const factor = velocityFactor.get();
    if (factor < 0) {
      directionFactor.current = -1;
    } else if (factor > 0) {
      directionFactor.current = 1;
    }

    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(factor), 2.5);

    let next = baseX.get() + moveBy;
    if (next <= -50) {
      next += 50;
    } else if (next > 0) {
      next -= 50;
    }
    baseX.set(next);
  });

  const xTransform = useTransform(baseX, (val) => `${val}%`);

  if (prefersReducedMotion) {
    return (
      <footer className="relative z-10 mt-auto w-full border-t-[3px] border-ink bg-maroon text-white py-2.5 px-4 overflow-hidden">
        <p className="font-mono text-xs sm:text-sm font-bold tracking-wider uppercase text-center truncate">
          {TICKER_TEXT}
        </p>
      </footer>
    );
  }

  return (
    <footer
      aria-label="Event ticker"
      className="relative z-10 mt-auto w-full border-t-[3px] border-ink bg-maroon text-white py-2.5 overflow-hidden select-none"
    >
      <motion.div
        className="flex w-max whitespace-nowrap font-mono text-xs sm:text-sm font-bold tracking-wider uppercase"
        style={{ x: xTransform }}
      >
        {[0, 1, 2, 3, 4, 5].map((copyIdx) => (
          <span key={copyIdx} className="inline-block pr-4" aria-hidden={copyIdx > 0}>
            {TICKER_TEXT}
          </span>
        ))}
      </motion.div>
    </footer>
  );
}
