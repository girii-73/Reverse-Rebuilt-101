"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightLeft, Plus, MoveRight, X } from "lucide-react";
import type { Team } from "@/lib/pairTeams";

export interface SelectedMemberTarget {
  teamIndex: number;
  memberIndex: number;
  memberName: string;
  anchorRect: {
    top: number;
    left: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
}

interface MoveParticipantPanelProps {
  selected: SelectedMemberTarget | null;
  teams: readonly Team[];
  onClose: () => void;
  onMoveToTeam: (targetTeamIdx: number) => void;
  onSwapWithMember: (targetTeamIdx: number, targetMemberIdx: number) => void;
  onMoveToNewTeam: () => void;
}

const POPOVER_WIDTH = 340;
const VIEWPORT_PAD = 16;

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  return Array.from(nodes).filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0
  );
}

export function MoveParticipantPanel({
  selected,
  teams,
  onClose,
  onMoveToTeam,
  onSwapWithMember,
  onMoveToNewTeam,
}: MoveParticipantPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 800,
  });

  useEffect(() => {
    const syncSize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    syncSize();
    window.addEventListener("resize", syncSize);
    return () => window.removeEventListener("resize", syncSize);
  }, []);

  useEffect(() => {
    if (!selected) return;

    const raf = window.requestAnimationFrame(() => {
      if (panelRef.current) {
        const firstAction = panelRef.current.querySelector<HTMLElement>(
          '[data-move-action="true"]'
        );
        if (firstAction) {
          firstAction.focus();
        } else {
          const focusables = getFocusableElements(panelRef.current);
          focusables[0]?.focus();
        }
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!panelRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
          return;
        }

        if (e.shiftKey) {
          if (active === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [selected, onClose]);

  const isDesktop = viewport.width >= 640;

  const desktopCoords = useMemo(() => {
    if (!selected || !isDesktop) return null;

    const { anchorRect } = selected;
    const panelWidth = Math.min(POPOVER_WIDTH, viewport.width - VIEWPORT_PAD * 2);
    const estHeight = Math.min(440, viewport.height - VIEWPORT_PAD * 2);

    let left = anchorRect.right + 12;
    if (left + panelWidth > viewport.width - VIEWPORT_PAD) {
      left = anchorRect.left - panelWidth - 12;
    }
    left = Math.max(
      VIEWPORT_PAD,
      Math.min(left, viewport.width - panelWidth - VIEWPORT_PAD)
    );

    let top = anchorRect.top - 14;
    if (top + estHeight > viewport.height - VIEWPORT_PAD) {
      top = viewport.height - estHeight - VIEWPORT_PAD;
    }
    top = Math.max(VIEWPORT_PAD, top);

    return { top, left, width: panelWidth, maxHeight: estHeight };
  }, [selected, isDesktop, viewport]);

  if (!selected) return null;

  const otherTeams = teams
    .map((team, idx) => ({ team, idx }))
    .filter(({ idx }) => idx !== selected.teamIndex);

  const nextNewTeamNumber = teams.length + 1;

  return (
    <div
      className={`fixed inset-0 z-50 ${
        isDesktop ? "bg-transparent" : "bg-ink/50 flex items-end justify-center"
      }`}
      onClick={onClose}
      role="presentation"
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-panel-title"
        onClick={(e) => e.stopPropagation()}
        initial={
          prefersReducedMotion
            ? false
            : isDesktop
            ? { opacity: 0, scale: 0.96, y: 4 }
            : { opacity: 0, y: 24 }
        }
        animate={
          prefersReducedMotion
            ? { opacity: 1 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={
          prefersReducedMotion ? { duration: 0 } : { duration: 0.14 }
        }
        style={
          isDesktop && desktopCoords
            ? {
                position: "fixed",
                top: desktopCoords.top,
                left: desktopCoords.left,
                width: desktopCoords.width,
                maxHeight: desktopCoords.maxHeight,
              }
            : undefined
        }
        className={
          isDesktop
            ? "neo-card bg-white flex flex-col overflow-hidden"
            : "w-full max-h-[82vh] bg-white border-t-[3px] border-x-[3px] border-ink rounded-t-[8px] flex flex-col overflow-hidden"
        }
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink bg-maroon px-4 py-3 text-white shrink-0">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
              Team {selected.teamIndex + 1}
            </p>
            <h3
              id="move-panel-title"
              className="font-display text-lg sm:text-xl tracking-tight truncate"
            >
              Move {selected.memberName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close move panel"
            className="neo-focus shrink-0 rounded-[6px] border-2 border-white/85 p-1 text-white hover:bg-white hover:text-ink transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          </button>
        </div>

        {/* Team list */}
        <div className="flex-1 overflow-y-auto bg-cream p-3.5 space-y-2.5">
          {otherTeams.map(({ team, idx }) => {
            const hasSpace = team.members.length < 2;
            return (
              <div
                key={team.teamNumber}
                className="rounded-[8px] border-[2.5px] border-ink bg-white p-2.5 shadow-[3px_3px_0_0_#14100E]"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-maroon">
                    TEAM {team.teamNumber}
                  </span>
                  <span
                    className={`rounded-[4px] border border-ink px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      hasSpace
                        ? "bg-teal text-ink"
                        : "bg-stem-cream text-ink"
                    }`}
                  >
                    {hasSpace ? "1 SPOT OPEN" : "FULL (2/2)"}
                  </span>
                </div>

                {hasSpace ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted truncate">
                      {team.members[0] ?? "Empty"}
                    </span>
                    <button
                      type="button"
                      data-move-action="true"
                      onClick={() => onMoveToTeam(idx)}
                      className="neo-btn-sm neo-focus shrink-0 bg-teal text-ink font-mono text-xs font-bold uppercase px-3 py-1.5 inline-flex items-center gap-1.5"
                    >
                      <MoveRight className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      <span>Move here</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5">
                    {team.members.map((memberName, mIdx) => (
                      <button
                        key={`${team.teamNumber}-${mIdx}`}
                        type="button"
                        data-move-action="true"
                        onClick={() => onSwapWithMember(idx, mIdx)}
                        className="neo-btn-sm neo-focus w-full bg-stem-cream text-ink font-sans text-xs font-bold px-2.5 py-1.5 inline-flex items-center justify-between gap-2 text-left"
                      >
                        <span className="truncate">
                          Swap with {memberName}
                        </span>
                        <ArrowRightLeft
                          className="w-3.5 h-3.5 shrink-0 stroke-[2.5]"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* + New team option */}
          <div className="rounded-[8px] border-[2.5px] border-dashed border-ink bg-white p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold uppercase text-ink">
                  Team {nextNewTeamNumber} (SOLO)
                </p>
                <p className="text-[11px] font-medium text-muted">
                  Place {selected.memberName} in a separate team
                </p>
              </div>
              <button
                type="button"
                data-move-action="true"
                onClick={onMoveToNewTeam}
                className="neo-btn-sm neo-focus shrink-0 bg-yellow text-ink font-mono text-xs font-bold uppercase px-3 py-1.5 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                <span>New team</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
