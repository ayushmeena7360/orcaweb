"use client";

import { useEffect, useRef } from "react";
import { LazyScene } from "@/components/three/LazyScene";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

export type Step = { title: string; body: string };

/**
 * Sticky storytelling: a rising particle helix (growth) stays pinned while the
 * steps scroll by; a glowing progress rail fills with scroll.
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
    <div ref={root} className="grid gap-8 lg:grid-cols-2 lg:gap-20">
      <div className="sticky top-[calc(var(--nav-h)+1rem)] h-[26vh] self-start max-lg:-mb-[18vh] md:h-[38vh] max-lg:opacity-50 lg:h-[calc(100svh-var(--nav-h)-2rem)]">
        <div aria-hidden className="absolute inset-[15%] rounded-full bg-marine/30 blur-[90px]" />
        <LazyScene variant="process" scatterRef={scatter} className="absolute inset-0" />
      </div>
      <ol data-steps className="relative space-y-3 pl-8 md:space-y-6 md:pl-14">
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
            className="group relative rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 transition-[background-color,border-color] duration-700 md:p-9 [&.is-active]:border-biolume/40 [&.is-active]:bg-sea/[0.07]"
          >
            <span
              aria-hidden
              className="absolute -left-[1.6rem] top-6 h-3 w-3 rounded-full border border-biolume bg-abyss transition-all duration-500 md:-left-[2.65rem] md:top-9 group-[.is-active]:scale-125 group-[.is-active]:bg-biolume group-[.is-active]:shadow-[0_0_16px_#22d3ee]"
            />
            <p className="text-eyebrow text-biolume">Step {String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-lg font-bold md:mt-3 tracking-tight text-white md:text-3xl">
              {s.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-mist md:mt-4 md:text-base">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
