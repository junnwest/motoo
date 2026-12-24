"use client";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/**
 * The one place GSAP is configured. Import `gsap` from here, never from
 * "gsap" directly, so the plugins are registered and the eases exist before
 * anything animates.
 *
 * The vocabulary is the CSS one in globals.css (`--ease-out-soft`,
 * `--duration-swift`, `--duration-settle`), mirrored rather than re-invented,
 * so a tweened element and a `transition-*` class move alike. `slow` is the
 * only addition — for numbers counting up, which read as jitter when fast.
 *
 * Motion here is feedback, not decoration: content is fully rendered by the
 * server and only *animates from* an offset state, so a page without JS, or
 * with reduced motion, shows the final state immediately.
 */
if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, CustomEase, Flip, ScrollTrigger);
  CustomEase.create("soft", "0.22,1,0.36,1");
  CustomEase.create("softInOut", "0.65,0,0.35,1");
  gsap.defaults({ ease: "soft", duration: 0.32 });
}

export const DUR = { swift: 0.15, settle: 0.32, slow: 0.9 } as const;

/** True when the OS asks for reduced motion. Read at call time, not cached:
 *  the setting can change while a tab is open. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export { gsap, Flip, ScrollTrigger, useGSAP };
