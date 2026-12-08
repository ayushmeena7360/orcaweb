"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, isCoarsePointer, prefersReducedMotion } from "@/lib/gsap";

/**
 * A soft glow + ring that trail the native cursor (the native cursor stays visible,
 * so nothing about precision or accessibility changes). The ring grows over links.
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  // only mount on mouse devices: on touch screens these fixed elements would just add layout width
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device capability is only known on the client
    setEnabled(!isCoarsePointer() && !prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const r = ring.current!,
      g = glow.current!;
    gsap.set([r, g], { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    const rx = gsap.quickTo(r, "x", { duration: 0.35, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: 0.35, ease: "power3" });
    const gx = gsap.quickTo(g, "x", { duration: 1.2, ease: "power3" });
    const gy = gsap.quickTo(g, "y", { duration: 1.2, ease: "power3" });
    let shown = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!shown) {
        shown = true;
        gsap.to([r, g], { autoAlpha: 1, duration: 0.6 });
      }
      rx(e.clientX);
      ry(e.clientY);
      gx(e.clientX);
      gy(e.clientY);
      const t = e.target as HTMLElement | null;
      const hot = !!t?.closest("a, button, [role='button'], input, textarea, select, label");
      r.dataset.hot = hot ? "1" : "0";
    };
    const out = () => {
      shown = false;
      gsap.to([r, g], { autoAlpha: 0, duration: 0.4 });
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div
        ref={glow}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-0 h-[420px] w-[420px] rounded-full opacity-0 mix-blend-screen [background:radial-gradient(circle,rgba(34,211,238,0.16),transparent_65%)]"
      />
      <div
        ref={ring}
        aria-hidden
        data-hot="0"
        className="pointer-events-none fixed left-0 top-0 z-[70] h-8 w-8 rounded-full border border-biolume/60 opacity-0 transition-[width,height,background-color,border-color] duration-300 data-[hot='1']:h-14 data-[hot='1']:w-14 data-[hot='1']:border-biolume data-[hot='1']:bg-sea/10"
      />
    </>
  );
}
