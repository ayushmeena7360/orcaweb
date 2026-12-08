"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: "expo.out", duration: 1.2 });
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Seconds until the first-load splash has lifted (0 if it isn't showing on this load). */
export const splashRemaining = () =>
  typeof document === "undefined" || document.documentElement.classList.contains("no-intro") || prefersReducedMotion()
    ? 0
    : Math.max(0, 0.8 - performance.now() / 1000);

export const isCoarsePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

export { gsap, ScrollTrigger, SplitText };
