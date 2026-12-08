"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/**
 * Remounts on every navigation: the new page fades up quickly. Opacity + a small transform
 * only (compositor work), so it stays smooth even while the new page is still settling.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const page = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const w = window as unknown as { __orcaNav?: boolean };
    const first = !w.__orcaNav;
    // set asynchronously so React StrictMode's double-invoke still sees the first load
    window.setTimeout(() => (w.__orcaNav = true), 0);
    if (first) return;
    // context.revert() restores inline styles, so an interrupted transition never leaves the page hidden
    const ctx = gsap.context(() => {
      gsap.fromTo(page.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out", clearProps: "all" });
    });
    return () => ctx.revert();
  }, []);

  return <div ref={page}>{children}</div>;
}
