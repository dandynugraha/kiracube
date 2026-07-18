"use client";

import { useMemo } from "react";

const COLORS = ["#800080", "#008080", "#FFD500", "#FF5900", "#009B48", "#0045AD"];

// PRNG deterministik (mulberry32) supaya render tetap pure
function rand(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Hujan konfeti sederhana berbasis CSS untuk momen perayaan. */
export default function Confetti({ count = 26 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: rand(i * 4) * 100,
        delay: rand(i * 4 + 1) * 1.2,
        color: COLORS[i % COLORS.length],
        rotate: rand(i * 4 + 2) * 360,
        size: 6 + rand(i * 4 + 3) * 6,
      })),
    [count]
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="animate-confetti absolute rounded-[2px]"
          style={{
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.size * 1.4,
            background: p.color,
            transform: `rotate(${p.rotate}deg)`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
