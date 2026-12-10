"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface DecryptedTextProps {
  text: string;
  speed?: number;
  characters?: string;
  className?: string;
  encryptedClassName?: string;
}

const DEFAULT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@%&✦";

/**
 * Adapted from React Bits DecryptedText: sequentially decodes characters on mount
 * and on hover, respecting prefers-reduced-motion without layout jitter.
 */
export function DecryptedText({
  text,
  speed = 32,
  characters = DEFAULT_CHARS,
  className = "",
  encryptedClassName = "text-maroon",
}: DecryptedTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const [displayChars, setDisplayChars] = useState<string[]>(() =>
    text.split("")
  );
  const [revealedCount, setRevealedCount] = useState<number>(text.length);
  const [isAnimating, setIsAnimating] = useState(false);
  const timerRef = useRef<number | null>(null);
  const hasPlayedInitialRef = useRef(false);

  const stopAnimation = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsAnimating(false);
    setRevealedCount(text.length);
    setDisplayChars(text.split(""));
  }, [text]);

  const runScramble = useCallback(() => {
    if (prefersReducedMotion) {
      stopAnimation();
      return;
    }

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const chars = text.split("");
    let tick = 0;
    const ticksPerChar = 2;
    let lockedCount = 0;

    setIsAnimating(true);
    setRevealedCount(0);

    timerRef.current = window.setInterval(() => {
      tick += 1;
      if (tick % ticksPerChar === 0) {
        lockedCount += 1;
        while (
          lockedCount < chars.length &&
          (chars[lockedCount] === " " || chars[lockedCount] === "—")
        ) {
          lockedCount += 1;
        }
      }

      const next = chars.map((ch, idx) => {
        if (ch === " " || ch === "—" || idx < lockedCount) {
          return ch;
        }
        const randIdx = Math.floor(Math.random() * characters.length);
        return characters[randIdx] ?? ch;
      });

      setDisplayChars(next);
      setRevealedCount(lockedCount);

      if (lockedCount >= chars.length) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDisplayChars(chars);
        setRevealedCount(chars.length);
        setIsAnimating(false);
      }
    }, speed);
  }, [characters, prefersReducedMotion, speed, stopAnimation, text]);

  useEffect(() => {
    if (prefersReducedMotion) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    if (!hasPlayedInitialRef.current) {
      hasPlayedInitialRef.current = true;
      const startId = window.setTimeout(() => runScramble(), 80);
      return () => {
        window.clearTimeout(startId);
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
        }
      };
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [prefersReducedMotion, runScramble]);

  const effectiveChars = prefersReducedMotion ? text.split("") : displayChars;
  const effectiveRevealedCount = prefersReducedMotion ? text.length : revealedCount;

  return (
    <span
      className={`inline-block ${className}`}
      onMouseEnter={() => {
        if (!isAnimating && !prefersReducedMotion) {
          runScramble();
        }
      }}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {effectiveChars.map((ch, idx) => {
          const isEncrypted =
            idx >= effectiveRevealedCount && ch !== " " && ch !== "—";
          return (
            <span
              key={idx}
              className={isEncrypted ? encryptedClassName : undefined}
            >
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
}
