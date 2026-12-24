"use client";

import { useRef } from "react";
import { Mochi } from "@/components/Mochi";
import { IconHeart, IconTag } from "@/components/ui/Icons";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion";
import { scrollerFor } from "@/components/ui/Reveal";

/**
 * 후원 → 모찌 보너스 → 마켓, as three steps joined by a line that draws itself
 * when scrolled into view, with a mochi hopping along it. The order is the
 * point: the money goes to the creator first and the mochi comes *after*, as a
 * bonus — never bought (DECISIONS 2026-08-09, the donation pivot). Showing it
 * as a sequence says that without another paragraph.
 *
 * Server HTML is the finished state (line drawn, steps visible); motion only
 * plays if the section starts below the fold — see <Reveal> for why.
 */
export function FlowSteps({
  steps,
}: {
  steps: [
    { title: string; body: string },
    { title: string; body: string },
    { title: string; body: string },
  ];
}) {
  const ref = useRef<HTMLOListElement>(null);
  const icons = [
    <IconHeart key="h" className="h-5 w-5" />,
    <Mochi key="m" width={22} height={18} />,
    <IconTag key="t" className="h-5 w-5" />,
  ];

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion()) return;
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          scroller: scrollerFor(el),
          start: "top 80%",
          once: true,
        },
      });
      tl.from("[data-step]", { autoAlpha: 0, y: 14, stagger: 0.14, duration: 0.5 })
        .from("[data-line]", { scaleX: 0, duration: 0.9, ease: "softInOut" }, 0.1)
        .fromTo(
          "[data-hopper]",
          { left: "0%", autoAlpha: 0 },
          { left: "100%", autoAlpha: 1, duration: 0.9, ease: "softInOut" },
          0.1,
        )
        .to("[data-hopper]", { autoAlpha: 0, duration: 0.25 });
    },
    { scope: ref },
  );

  return (
    <ol ref={ref} className="relative grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-6">
      {/* The connector: behind the three badges, desktop only (stacked steps
          read top-to-bottom on their own). Inset by half a badge each side so
          it starts and ends at badge centres. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[calc(16.67%)] right-[calc(16.67%)] top-6 hidden sm:block"
      >
        <div data-line className="h-px w-full origin-left bg-coral-soft" />
        <span
          data-hopper
          className="invisible absolute -top-[9px] -translate-x-1/2 text-coral"
        >
          <Mochi width={20} height={16} />
        </span>
      </div>
      {steps.map((s, i) => (
        <li key={s.title} data-step className="relative flex flex-col items-center text-center">
          <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-line-2 bg-card text-coral-deep">
            {icons[i]}
          </span>
          {/* No 01/02/03: the <ol>, the drawn line and the mochi travelling
              along it already say the order. */}
          <h3 className="mt-4 break-keep text-lg font-bold text-ink">{s.title}</h3>
          <p className="mt-1.5 max-w-[240px] break-keep text-sm leading-relaxed text-body">
            {s.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
