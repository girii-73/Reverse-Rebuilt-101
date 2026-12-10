"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Team } from "@/lib/pairTeams";

interface TeamCardProps {
  team: Team;
  index: number;
  generationId: number;
}

const CARD_BG_CLASSES = [
  "bg-coral",
  "bg-teal",
  "bg-blush",
  "bg-stem-cream",
] as const;

export function TeamCard({ team, index, generationId }: TeamCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const bgClass = CARD_BG_CLASSES[index % CARD_BG_CLASSES.length];
  const restRotate = index % 2 === 0 ? -1 : 1;
  const staggerDelay = Math.min(index * 0.04, 0.55);

  return (
    <motion.article
      key={`${generationId}-${team.teamNumber}`}
      initial={
        prefersReducedMotion
          ? false
          : {
              opacity: 0,
              y: 18,
              scale: 0.94,
              rotate: index % 2 === 0 ? -3 : 3,
            }
      }
      animate={
        prefersReducedMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              y: 0,
              scale: 1,
              rotate: restRotate,
            }
      }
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
              delay: staggerDelay,
            }
      }
      className={`neo-card neo-team-card flex flex-col overflow-hidden ${bgClass} text-ink`}
      style={
        prefersReducedMotion
          ? { transform: `rotate(${restRotate}deg)` }
          : undefined
      }
    >
      {/* Maroon header strip with crisp white text */}
      <header className="flex items-center justify-between gap-2 border-b-[3px] border-ink bg-maroon px-3.5 py-2.5 text-white">
        <h3 className="font-mono text-sm sm:text-base font-bold uppercase tracking-wider">
          TEAM {team.teamNumber}
        </h3>
        {team.isSolo ? (
          <span className="rounded-[4px] border-2 border-ink bg-yellow px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
            SOLO
          </span>
        ) : (
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/90">
            PAIR
          </span>
        )}
      </header>

      {/* Member list */}
      <ul className="flex flex-1 flex-col justify-center gap-2.5 p-4">
        {team.members.map((member, memberIdx) => (
          <li key={`${team.teamNumber}-${memberIdx}`} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border-2 border-ink bg-white font-mono text-xs font-bold text-ink shadow-[2px_2px_0_0_#14100E]"
            >
              {memberIdx + 1}
            </span>
            <span className="font-sans text-base sm:text-[17px] font-bold leading-snug text-ink break-words">
              {member}
            </span>
          </li>
        ))}
      </ul>
    </motion.article>
  );
}
