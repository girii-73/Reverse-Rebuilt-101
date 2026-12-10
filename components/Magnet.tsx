"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

interface MagnetProps {
  children: ReactNode;
  padding?: number;
  maxOffset?: number;
  magnetStrength?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * Adapted from React Bits Magnet: gently pulls the wrapped CTA toward the pointer
 * inside a bounded activation radius, disabled on reduced motion or coarse pointers.
 */
export function Magnet({
  children,
  padding = 64,
  maxOffset = 8,
  magnetStrength = 6,
  disabled = false,
  className = "",
}: MagnetProps) {
  const prefersReducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (disabled || prefersReducedMotion) {
      return;
    }

    const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches;
    if (isCoarse) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = wrapperRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = e.clientX - centerX;
      const distY = e.clientY - centerY;

      if (
        Math.abs(distX) < rect.width / 2 + padding &&
        Math.abs(distY) < rect.height / 2 + padding
      ) {
        setIsActive(true);
        const clampedX = Math.max(
          -maxOffset,
          Math.min(maxOffset, distX / magnetStrength)
        );
        const clampedY = Math.max(
          -maxOffset,
          Math.min(maxOffset, distY / magnetStrength)
        );
        setPosition({ x: clampedX, y: clampedY });
      } else {
        setIsActive(false);
        setPosition({ x: 0, y: 0 });
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [disabled, magnetStrength, maxOffset, padding, prefersReducedMotion]);

  const effectivePos =
    disabled || prefersReducedMotion ? { x: 0, y: 0 } : position;

  return (
    <div ref={wrapperRef} className={`inline-block ${className}`}>
      <div
        style={{
          transform: `translate3d(${effectivePos.x}px, ${effectivePos.y}px, 0)`,
          transition: isActive
            ? "transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)"
            : "transform 0.42s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
