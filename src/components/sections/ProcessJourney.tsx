"use client";

import { useEffect, useRef } from "react";
import { LazyScene } from "@/components/three/LazyScene";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

export type Step = { title: string; body: string };

/**
 * Sticky storytelling: a rising particle helix (growth) stays pinned while the
 * steps scroll by; a glowing progress rail fills with scroll. Below lg there is no column for
 * the helix, so only the steps show (it would sit on top of their text).
 */
export function ProcessJourney({ steps }: { steps: Step[] }) {
  const root = useRef<HTMLDivElement>(null);
  const scatter = useRef(0);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-rail]",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: "[data-steps]", start: "top 60%", end: "bottom 60%", scrub: true } },
      );
      gsap.utils.toArray<HTMLElement>("[data-step]").forEach((step) => {
        ScrollTrigger.create({
          trigger: step,
          start: "top 62%",
          end: "bottom 62%",
          toggleClass: { targets: step, className: "is-active" },
        });
        gsap.from(step, { y: 60, autoAlpha: 0, duration: 1.2, scrollTrigger: { trigger: step, start: "top 88%", once: true } });
      });
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "top 30%",
        scrub: true,
        onUpdate: (s) => (scatter.current = (1 - s.progress) * 0.6),
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative grid gap-8 lg:grid-cols-2 lg:gap-20">
      <div className="sticky top-[calc(var(--nav-h)+1rem)] hidden h-[min(42rem,calc(100svh-var(--nav-h)-2rem))] self-start lg:block">
        <div aria-hidden className="absolute inset-[15%] rounded-full bg-marine/30 blur-[90px]" />
        <LazyScene variant="process" scatterRef={scatter} className="absolute inset-0" />
      </div>
      {/* Below lg there is no side column, so the helix rides behind the steps as a faint,
          non-interactive backdrop — the effect returns without sitting on top of the text. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 lg:hidden">
        <div className="absolute inset-[18%] rounded-full bg-marine/30 blur-[80px]" />
        <LazyScene variant="process" scatterRef={scatter} className="absolute inset-0 opacity-40" />
      </div>
      <ol data-steps className="relative z-10 space-y-4 pl-8 md:space-y-6 md:pl-14">
        <span aria-hidden className="absolute bottom-0 left-3 top-0 w-px bg-white/10 md:left-5" />
        <span
          aria-hidden
          data-rail
          className="absolute bottom-0 left-3 top-0 w-px origin-top bg-gradient-to-b from-biolume via-sea to-tide shadow-[0_0_12px_#22d3ee] md:left-5"
        />
        {steps.map((s, i) => (
          <li
            key={s.title}
            data-step
            className="group relative rounded-card border border-white/[0.08] bg-white/[0.03] p-6 transition-[background-color,border-color] duration-700 md:p-8 [&.is-active]:border-biolume/40 [&.is-active]:bg-sea/[0.07]"
          >
            <span
              aria-hidden
              className="absolute -left-[26.5px] top-[1.7rem] h-3 w-3 rounded-full border border-biolume bg-abyss transition-all duration-500 md:-left-[42.5px] md:top-[2.2rem] group-[.is-active]:scale-125 group-[.is-active]:bg-biolume group-[.is-active]:shadow-[0_0_16px_#22d3ee]"
            />
            <p className="text-eyebrow text-biolume">Step {String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-3 text-h3 text-white">
              {s.title}
            </h3>
            <p className="mt-2 text-copy text-mist md:mt-3">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
