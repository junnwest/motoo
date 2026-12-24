"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion, DUR } from "@/lib/motion";
import { scrollerFor } from "@/components/ui/Reveal";
import { formatCount, formatKrw } from "@/lib/format";

const FORMATS = {
  /** 1,234 */
  plain: (n: number) => n.toLocaleString("ko-KR"),
  /** ₩1,234 */
  krw: formatKrw,
  /** 1.2k */
  compact: formatCount,
} as const;

/**
 * A number that rolls up from zero the first time it's seen.
 *
 * The server renders the final value, so the real number is what a crawler,
 * a no-JS visitor and a reduced-motion visitor get. A format *name* rather
 * than a function, because this is used from server components and functions
 * don't cross that boundary.
 *
 * Tabular figures always: a proportional "1" is narrower than an "8", so a
 * rolling number would shake its neighbours sideways on every frame.
 */
export function CountUp({
  value,
  format = "plain",
  className = "",
}: {
  value: number;
  format?: keyof typeof FORMATS;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = FORMATS[format];

  useGSAP(
    () => {
      // Write to React's own text node, never `textContent`: replacing the node
      // would leave React updating a detached one when `value` next changes.
      const text = ref.current?.firstChild;
      if (!text || prefersReducedMotion() || value <= 0) return;
      const state = { n: 0 };
      text.nodeValue = fmt(0);
      gsap.to(state, {
        n: value,
        duration: DUR.slow,
        ease: "power2.out",
        onUpdate: () => {
          text.nodeValue = fmt(Math.round(state.n));
        },
        scrollTrigger: {
          trigger: ref.current,
          scroller: scrollerFor(ref.current!),
          start: "top 95%",
          once: true,
        },
      });
    },
    { dependencies: [value] },
  );

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {fmt(value)}
    </span>
  );
}
