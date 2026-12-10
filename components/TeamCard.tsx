"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Team } from "@/lib/pairTeams";

interface TeamCardProps {
  team: Team;
  index: number;
  selectedMemberIndex: number | null;
  onSelectMember: (
    teamIndex: number,
    memberIndex: number,
    buttonEl: HTMLButtonElement
  ) => void;
}

const CARD_BG_CLASSES = [
  "bg-coral",
  "bg-teal",
  "bg-blush",
  "bg-stem-cream",
] as const;

export function TeamCard({
  team,
  index,
  selectedMemberIndex,
  onSelectMember,
}: TeamCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const bgClass = CARD_BG_CLASSES[index % CARD_BG_CLASSES.length];
  const restRotate = index % 2 === 0 ? -1 : 1;
  const staggerDelay = Math.min(index * 0.04, 0.55);

  return (
    <motion.article
      layout={!prefersReducedMotion}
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
              layout: { type: "spring", stiffness: 460, damping: 32 },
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

      {/* Clickable member list */}
      <ul className="flex flex-1 flex-col justify-center gap-2.5 p-3.5">
        {team.members.map((member, memberIdx) => {
          const isSelected = selectedMemberIndex === memberIdx;
          const isManual = Boolean(team.manualFlags?.[memberIdx]);

          return (
            <motion.li
              key={`${member}-${memberIdx}-${isManual ? "m" : "s"}`}
              layout={!prefersReducedMotion}
              initial={
                prefersReducedMotion
                  ? false
                  : { scale: 0.94, opacity: 0.8 }
              }
              animate={{ scale: 1, opacity: 1 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 480, damping: 28 }
              }
            >
              <button
                type="button"
                aria-pressed={isSelected}
                aria-haspopup="dialog"
                onClick={(e) =>
                  onSelectMember(index, memberIdx, e.currentTarget)
                }
                className={`neo-focus w-full rounded-[6px] px-2.5 py-2 flex items-center gap-2.5 text-left transition-transform cursor-pointer ${
                  isSelected
                    ? "border-[3px] border-ink bg-tomato text-white shadow-[4px_4px_0_0_#14100E] -translate-x-0.5 -translate-y-0.5"
                    : "border-2 border-ink bg-white/95 text-ink shadow-[2px_2px_0_0_#14100E] hover:bg-white hover:-translate-x-0.5 hover:-translate-y-0.5"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border-2 border-ink bg-white font-mono text-xs font-bold text-ink"
                >
                  {memberIdx + 1}
                </span>

                <span className="flex-1 min-w-0 font-sans text-sm sm:text-[15px] font-bold leading-snug break-words">
                  {member}
                </span>

                {isManual && (
                  <span className="shrink-0 rounded-[4px] border-[1.5px] border-ink bg-yellow px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                    MANUAL
                  </span>
                )}
              </button>
            </motion.li>
          );
        })}
      </ul>
    </motion.article>
  );
}
