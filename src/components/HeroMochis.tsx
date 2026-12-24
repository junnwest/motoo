"use client";

import { useRef } from "react";
import { Mochi } from "@/components/Mochi";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion";

/**
 * A few mochi drifting around a hero heading — decoration, so `aria-hidden`
 * and pointer-transparent. Each bobs on the CSS `floaty` loop (Mochi's own
 * `float`), and on a fine pointer the cluster leans away from the cursor by
 * depth, nearer ones further, so the hero has a little parallax without any
 * scroll hijacking.
 *
 * The parallax moves a wrapper, the float moves the svg inside it: two
 * transforms on one element would overwrite each other.
 */
const MOCHIS = [
  // left/top in %, size in px, depth 0–1 (nearer = moves more), tint
  { x: 8, y: 22, w: 46, d: 0.9, c: "text-coral-soft", dur: 5.2, delay: 0 },
  { x: 16, y: 70, w: 26, d: 0.4, c: "text-coral-chip", dur: 6.1, delay: 0.8 },
  { x: 86, y: 18, w: 34, d: 0.6, c: "text-coral-chip", dur: 5.6, delay: 0.4 },
  { x: 90, y: 62, w: 52, d: 1, c: "text-coral-soft", dur: 4.8, delay: 1.2 },
  { x: 76, y: 88, w: 20, d: 0.3, c: "text-coral-soft", dur: 6.4, delay: 0.2 },
] as const;

export function HeroMochis() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      // The wrappers render `invisible`: they're decoration, so a no-JS visitor
      // losing them costs nothing, while rendering them visible and hiding them
      // at hydration would flash them on every load.
      if (prefersReducedMotion()) {
        gsap.set("[data-mochi-wrap]", { autoAlpha: 1 });
        return;
      }

      // Arrive one by one after the heading has landed.
      gsap.fromTo(
        "[data-mochi-wrap]",
        { autoAlpha: 0, scale: 0.6 },
        {
          autoAlpha: 1,
          scale: 1,
          duration: 0.6,
          stagger: 0.08,
          delay: 0.35,
          ease: "back.out(1.8)",
        },
      );

      if (!window.matchMedia("(pointer: fine)").matches) return;
      const wraps = gsap.utils.toArray<HTMLElement>("[data-mochi-wrap]");
      const movers = wraps.map((el) => ({
        d: Number(el.dataset.depth),
        x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 0.9, ease: "power3.out" }),
      }));
      const onMove = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        for (const m of movers) {
          m.x(nx * -28 * m.d);
          m.y(ny * -20 * m.d);
        }
      };
      window.addEventListener("pointermove", onMove);
      return () => window.removeEventListener("pointermove", onMove);
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden sm:block"
    >
      {MOCHIS.map((m, i) => (
        <div
          key={i}
          data-mochi-wrap
          data-depth={m.d}
          className="invisible absolute"
          style={{ left: `${m.x}%`, top: `${m.y}%` }}
        >
          <Mochi
            width={m.w}
            height={Math.round((m.w * 21) / 26)}
            float
            floatDuration={m.dur}
            floatDelay={m.delay}
            className={m.c}
          />
        </div>
      ))}
    </div>
  );
}
