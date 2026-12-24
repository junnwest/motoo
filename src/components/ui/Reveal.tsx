"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/motion";

/**
 * Staggers its direct children up into place as they scroll into view.
 *
 * Scroll-triggered on purpose, not on mount: the server-rendered HTML is
 * painted before hydration, so a mount-time `from()` would show the content,
 * hide it, then animate it back — a flicker on every page load. Below the
 * fold nobody sees the hide. Above-the-fold entrances use the CSS
 * `.enter` keyframes in globals.css instead, which run from first paint.
 *
 * The scroller is found rather than assumed: inside ConsumerShell the page
 * scrolls in `#main`, not the window, and a ScrollTrigger watching the wrong
 * one never fires (the content would stay invisible).
 */
export function Reveal({
  children,
  className = "",
  stagger = 0.06,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  as?: "div" | "ul" | "ol" | "section";
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion()) return;
      const items = Array.from(el.children);
      if (items.length === 0) return;
      // Already on screen at hydration (short page, deep link): leave it be.
      // Hiding visible content to animate it back is exactly the flicker this
      // component exists to avoid.
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9) return;
      gsap.from(items, {
        autoAlpha: 0,
        y: 14,
        stagger,
        duration: 0.5,
        scrollTrigger: {
          trigger: el,
          scroller: scrollerFor(el),
          start: "top 88%",
          once: true,
        },
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  );
}

/** The nearest ancestor that actually scrolls, or the window. */
export function scrollerFor(el: Element): Element | Window {
  let node = el.parentElement;
  while (node && node !== document.body) {
    const oy = getComputedStyle(node).overflowY;
    if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return window;
}

// Re-measure once fonts land: Pretendard swapping in shifts every trigger's
// start position, and a stale one fires late or never.
if (typeof document !== "undefined") {
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
