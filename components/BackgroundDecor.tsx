/**
 * Pointer-events-none geometric brutalist background accents in reconciled palette colors.
 */
export function BackgroundDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Top-left 4-point star in yellow */}
      <svg
        viewBox="0 0 64 64"
        className="hidden sm:block absolute top-10 left-6 lg:left-14 w-11 h-11 rotate-12"
      >
        <path
          d="M32 4 L39 25 L60 32 L39 39 L32 60 L25 39 L4 32 L25 25 Z"
          fill="#F5B942"
          stroke="#14100E"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Top-right chunky teal diamond */}
      <svg
        viewBox="0 0 56 56"
        className="hidden sm:block absolute top-16 right-6 lg:right-16 w-10 h-10 -rotate-12"
      >
        <rect
          x="11"
          y="11"
          width="34"
          height="34"
          rx="4"
          fill="#50C8C8"
          stroke="#14100E"
          strokeWidth="3.5"
        />
      </svg>

      {/* Mid-left zigzag squiggle in coral */}
      <svg
        viewBox="0 0 88 44"
        className="hidden lg:block absolute top-1/2 left-6 w-20 h-10 -rotate-6"
      >
        <polyline
          points="6,32 22,12 38,32 54,12 70,32 82,18"
          fill="none"
          stroke="#14100E"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points="6,32 22,12 38,32 54,12 70,32 82,18"
          fill="none"
          stroke="#F07864"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Mid-right organic blob in blush */}
      <svg
        viewBox="0 0 72 72"
        className="hidden lg:block absolute top-[42%] right-8 w-14 h-14 rotate-12"
      >
        <path
          d="M36 8 C52 8, 64 18, 62 34 C60 52, 46 64, 30 62 C14 60, 8 46, 10 30 C12 16, 22 8, 36 8 Z"
          fill="#F4B5AE"
          stroke="#14100E"
          strokeWidth="3.5"
        />
      </svg>

      {/* Bottom-left mini circle cluster */}
      <svg
        viewBox="0 0 60 60"
        className="hidden md:block absolute bottom-20 left-10 w-10 h-10"
      >
        <circle
          cx="22"
          cy="34"
          r="14"
          fill="#F07864"
          stroke="#14100E"
          strokeWidth="3.2"
        />
        <circle
          cx="42"
          cy="18"
          r="8"
          fill="#50C8C8"
          stroke="#14100E"
          strokeWidth="3"
        />
      </svg>

      {/* Bottom-right star */}
      <svg
        viewBox="0 0 64 64"
        className="hidden md:block absolute bottom-24 right-10 w-12 h-12 -rotate-12"
      >
        <path
          d="M32 4 L39 25 L60 32 L39 39 L32 60 L25 39 L4 32 L25 25 Z"
          fill="#F5B942"
          stroke="#14100E"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
