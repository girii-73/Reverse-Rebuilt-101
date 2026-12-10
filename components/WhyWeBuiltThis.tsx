"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    number: "1",
    title: "PURE RANDOM",
    body: "Teams come from an unbiased random draw. Gender-blind, no hand-picking, no favourites.",
    bgClass: "bg-coral",
  },
  {
    number: "2",
    title: "BUILT FOR SPEED",
    body: "Upload the Excel, hit generate, done. No event time wasted sorting names.",
    bgClass: "bg-teal",
  },
  {
    number: "3",
    title: "EASY LAST-MINUTE FIXES",
    body: "Missed someone in the sheet? Add them. Need a different pairing? Move or swap people between teams.",
    bgClass: "bg-blush",
  },
  {
    number: "4",
    title: "READY TO SHARE",
    body: "Download a clean, branded PDF to print, post, or put up on the projector.",
    bgClass: "bg-stem-cream",
  },
] as const;

export function WhyWeBuiltThis() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="why-we-built-this-heading"
      className="mt-14 sm:mt-16 w-full"
    >
      <div className="text-center mb-7 sm:mb-8">
        <h2
          id="why-we-built-this-heading"
          className="font-display text-3xl sm:text-5xl uppercase tracking-tight leading-none text-maroon neo-headline-shadow"
        >
          WHY WE BUILT THIS
        </h2>
        <p className="mt-3.5 max-w-2xl mx-auto text-sm sm:text-base font-semibold text-ink leading-relaxed">
          Round 2 of Reverse Rebuilt 101 needs fair teams, fast. This tool turns
          the participant sheet into random teams of 2 in seconds. No chits, no
          bias, no manual shuffling.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {PILLARS.map((item, idx) => {
          const restRotate = idx % 2 === 0 ? -1 : 1;

          return (
            <motion.article
              key={item.number}
              initial={
                prefersReducedMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 18,
                      scale: 0.94,
                      rotate: idx % 2 === 0 ? -3 : 3,
                    }
              }
              whileInView={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      rotate: restRotate,
                    }
              }
              viewport={{ once: true, amount: 0.15 }}
              whileHover={
                prefersReducedMotion
                  ? undefined
                  : {
                      rotate: 0,
                      x: -2,
                      y: -2,
                      transition: { duration: 0.14 },
                    }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 380,
                      damping: 24,
                      delay: idx * 0.06,
                    }
              }
              className={`neo-card neo-team-card flex flex-col gap-3 p-5 ${item.bgClass} text-ink`}
              style={
                prefersReducedMotion
                  ? { transform: `rotate(${restRotate}deg)` }
                  : undefined
              }
            >
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border-2 border-ink bg-white font-mono text-xs font-bold text-ink shadow-[2px_2px_0_0_#14100E]"
                >
                  {item.number}
                </span>
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-ink">
                  {item.title}
                </h3>
              </div>

              <p className="font-sans text-sm font-semibold leading-snug text-ink">
                {item.body}
              </p>
            </motion.article>
          );
        })}
      </div>

      <div className="mt-6 neo-card-sm bg-tomato text-white px-4 py-3.5 sm:px-6 flex items-center justify-center gap-2.5 text-center">
        <ShieldCheck
          className="w-5 h-5 shrink-0 stroke-[2.5]"
          aria-hidden="true"
        />
        <p className="font-mono text-xs sm:text-sm font-bold tracking-wide">
          Everything runs in your browser. Participant names never leave your
          device.
        </p>
      </div>
    </section>
  );
}
