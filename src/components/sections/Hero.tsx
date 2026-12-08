"use client";

import { useEffect, useRef } from "react";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { OrcaVideo } from "./OrcaVideo";
import { gsap, prefersReducedMotion, splashRemaining } from "@/lib/gsap";

export function Hero({ sub, tagline = "Dominate the Digital Ocean" }: { sub: string; tagline?: string }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // on a fresh load the CSS splash covers the first moments: start the reveal as it lifts
      const delay = Math.max(0.15, splashRemaining() - 0.1);
      const tl = gsap.timeline({ delay });
      tl.from("[data-hero-line] > span", { yPercent: 110, rotate: 3, duration: 1.6, stagger: 0.12, ease: "expo.out" })
        .from("[data-hero-fade]", { y: 30, autoAlpha: 0, duration: 1.2, stagger: 0.1, ease: "expo.out" }, "-=1.1")
        .from("[data-hero-rule]", { scaleX: 0, duration: 1.6, ease: "expo.inOut" }, "-=1.4");

      // depth on exit: the copy drifts up and dissolves as you dive in
      const st = { trigger: el, start: "top top", end: "bottom top", scrub: true };
      gsap.to("[data-depth='1']", { yPercent: -60, ease: "none", scrollTrigger: st });
      gsap.to("[data-depth='3']", { yPercent: 40, autoAlpha: 0, ease: "none", scrollTrigger: st });

      // subtle pointer parallax on the type layers
      const layers = gsap.utils.toArray<HTMLElement>("[data-mouse]");
      const setters = layers.map((l) => ({
        x: gsap.quickTo(l, "x", { duration: 1.4, ease: "power3" }),
        y: gsap.quickTo(l, "y", { duration: 1.4, ease: "power3" }),
        k: parseFloat(l.dataset.mouse || "10"),
      }));
      const move = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        setters.forEach((s) => {
          s.x(nx * s.k);
          s.y(ny * s.k);
        });
      };
      window.addEventListener("pointermove", move, { passive: true });
      return () => window.removeEventListener("pointermove", move);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pb-[clamp(2rem,6vh,4rem)] pt-[calc(var(--nav-h)+1rem)]">
      {/* the water column — pure CSS so it's there before WebGL loads: surface light above, abyss below */}
      {/* light only: the water itself is the site-wide OceanBackdrop, so the dot orca (painted
          between the two) swims *behind* the hero copy */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(70%_45%_at_50%_-5%,rgba(103,232,249,0.26),transparent_70%),radial-gradient(55%_45%_at_50%_30%,rgba(8,145,178,0.22),transparent_65%)]" />
      <div aria-hidden className="ocean-rays -z-20" />
      <div aria-hidden className="absolute left-1/2 top-[30%] -z-10 h-[44vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sea/20 blur-[100px]" />

      {/* the dot orca (home page particle layer) swims inside this band, behind the copy */}
      <div aria-hidden data-morph="hero" className="relative mx-auto -mb-[5svh] h-[42svh] w-full max-w-[1320px] shrink-0 lg:-mb-[10svh] lg:h-[62svh]">
        {/* the orca: the brand's swimming clip, placed over this band (and escorting on scroll) */}
        <OrcaVideo />
      </div>

      <div className="container-x relative z-10 flex flex-1 flex-col items-center justify-center text-center">
        <h1 data-depth="1" className="font-[family-name:var(--font-display)] font-bold leading-none tracking-[-0.02em]">
          <span data-hero-line className="block overflow-hidden pb-[0.08em]">
            <span data-mouse="8" className="block bg-[linear-gradient(180deg,#ffffff_10%,#d9f6ff_55%,#7fd8f2_100%)] bg-clip-text text-[clamp(2.3rem,7.2vw,6.2rem)] text-transparent">
              ORCAWEB DIGITAL
            </span>
          </span>
          <span data-hero-line className="mt-2 block overflow-hidden">
            <span data-mouse="-6" className="block text-[clamp(0.8rem,1.55vw,1.3rem)] font-semibold uppercase tracking-[0.32em] text-biolume">
              {tagline}
            </span>
          </span>
        </h1>

        <div data-depth="3" className="mt-6 flex max-w-xl flex-col items-center">
          <span data-hero-rule aria-hidden className="mb-5 block h-px w-40 origin-center bg-gradient-to-r from-transparent via-biolume/70 to-transparent" />
          <p data-hero-fade className="text-sm leading-relaxed text-mist md:text-lg">
            {sub}
          </p>
          <div data-hero-fade className="mt-5 flex flex-wrap justify-center gap-2.5 md:mt-7 md:gap-3">
            <MagneticButton href="/contact-us/">
              Let&apos;s Connect <Arrow />
            </MagneticButton>
            <MagneticButton href="/services/" variant="ghost">
              Explore Our Services
            </MagneticButton>
          </div>
        </div>
      </div>

      <a
        href="#intro"
        data-hero-fade
        className="absolute bottom-8 right-[var(--gutter)] hidden items-center gap-3 text-eyebrow text-mist transition-colors hover:text-white xl:flex"
      >
        Scroll to dive
        <span className="relative block h-10 w-px overflow-hidden bg-white/15">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[float-y_1.8s_ease-in-out_infinite] bg-biolume" />
        </span>
      </a>
    </section>
  );
}
