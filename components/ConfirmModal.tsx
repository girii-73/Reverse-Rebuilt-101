"use client";

import { useEffect, useRef } from "react";
import { Shuffle, X } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  teamCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  isOpen,
  teamCount,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
      onClick={onCancel}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shuffle-confirm-title"
        aria-describedby="shuffle-confirm-desc"
        onClick={(e) => e.stopPropagation()}
        className="neo-card w-full max-w-md bg-white overflow-hidden"
      >
        <div className="flex items-center justify-between border-b-[3px] border-ink bg-tomato px-4 py-3 text-white">
          <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
            <Shuffle className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
            <span>Confirm Re-Shuffle</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="neo-focus rounded-[4px] border-2 border-white/80 p-1 text-white hover:bg-white hover:text-ink transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 bg-cream">
          <h2
            id="shuffle-confirm-title"
            className="font-display text-2xl uppercase tracking-tight text-ink mb-2"
          >
            Shuffle teams again?
          </h2>
          <p
            id="shuffle-confirm-desc"
            className="text-sm sm:text-base font-medium text-ink/90 mb-6"
          >
            This will replace all teams, including your manual changes. Any of
            the current{" "}
            <span className="font-mono font-bold">
              {teamCount} {teamCount === 1 ? "team" : "teams"}
            </span>{" "}
            already announced or exported will no longer match.
          </p>

          <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onCancel}
              className="neo-btn-sm neo-focus bg-white text-ink font-mono font-bold text-xs sm:text-sm uppercase px-4 py-2.5"
            >
              Keep Current Teams
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="neo-btn-sm neo-focus bg-coral text-ink font-mono font-bold text-xs sm:text-sm uppercase px-4 py-2.5 inline-flex items-center justify-center gap-2"
            >
              <Shuffle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Yes, Shuffle Again</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
