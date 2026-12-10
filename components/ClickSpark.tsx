"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
  color: string;
}

interface ClickSparkProps {
  children: ReactNode;
  sparkColors?: readonly string[];
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  duration?: number;
}

const DEFAULT_COLORS = ["#14100E", "#F07864", "#8B272B", "#50C8C8"];

/**
 * Adapted from React Bits ClickSpark: crisp flat-color radial ink & coral sparks
 * on click with zero blur/glow, disabled under prefers-reduced-motion.
 */
export function ClickSpark({
  children,
  sparkColors = DEFAULT_COLORS,
  sparkSize = 11,
  sparkRadius = 24,
  sparkCount = 8,
  duration = 380,
}: ClickSparkProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<Spark[]>([]);

  useEffect(() => {
    if (prefersReducedMotion) {
      sparksRef.current = [];
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const render = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      sparksRef.current = sparksRef.current.filter((spark) => {
        const elapsed = now - spark.startTime;
        if (elapsed >= duration) return false;

        const progress = elapsed / duration;
        const eased = 1 - Math.pow(1 - progress, 2);
        const distance = eased * sparkRadius;
        const length = sparkSize * (1 - progress * 0.85);

        const x1 = spark.x + distance * Math.cos(spark.angle);
        const y1 = spark.y + distance * Math.sin(spark.angle);
        const x2 = spark.x + (distance + length) * Math.cos(spark.angle);
        const y2 = spark.y + (distance + length) * Math.sin(spark.angle);

        ctx.strokeStyle = spark.color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "square";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        return true;
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [duration, prefersReducedMotion, sparkRadius, sparkSize]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;

    const now = performance.now();
    const batch: Spark[] = [];
    for (let i = 0; i < sparkCount; i++) {
      batch.push({
        x: e.clientX,
        y: e.clientY,
        angle: (2 * Math.PI * i) / sparkCount + (i % 2 === 0 ? 0.12 : -0.12),
        startTime: now,
        color: sparkColors[i % sparkColors.length] ?? "#14100E",
      });
    }
    sparksRef.current.push(...batch);
  };

  return (
    <div onPointerDown={handlePointerDown} className="relative flex-1 flex flex-col">
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50"
        />
      )}
      {children}
    </div>
  );
}
