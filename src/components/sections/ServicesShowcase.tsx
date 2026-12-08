"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { categories, servicePath, type Service } from "@/content/services";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

/**
 * Split-screen services: as the titles scroll past, the home page's particle layer
 * re-forms inside the sticky stage as each service's icon (Meta ∞, Google G, </> …).
 */
export function ServicesShowcase({ services, detailed = false }: { services: Service[]; detailed?: boolean }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const current = services[active];
  const cat = categories[current.category];

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    // context.revert() restores the from-state too, so StrictMode's double mount (and
    // route changes) never leave titles stuck at opacity 0
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>("[data-service]", el);
      items.forEach((item, i) =>
        ScrollTrigger.create({
          trigger: item,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (s) => s.isActive && setActive(i),
        }),
      );
      if (!prefersReducedMotion()) {
        items.forEach((item) => {
          gsap.from(item.querySelector("[data-service-title]"), {
            yPercent: 60,
            autoAlpha: 0,
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: { trigger: item, start: "top 92%", once: true },
          });
        });
      }
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div data-morph-zone="services" className="relative grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      {/* sticky stage: the page's particle layer re-forms here as each service's icon */}
      <div className="sticky top-[calc(var(--nav-h)+0.5rem)] z-20 h-[22svh] self-start md:h-[30svh] lg:top-[calc(var(--nav-h)+1rem)] lg:z-0 lg:h-[calc(100svh-var(--nav-h)-2rem)]">
        <div className="relative h-full overflow-hidden rounded-[1.6rem] border border-white/[0.07] bg-[radial-gradient(80%_70%_at_50%_45%,rgba(12,74,110,0.55),rgba(2,9,16,0.96)_75%)] backdrop-blur-md lg:rounded-[2rem] lg:bg-[radial-gradient(80%_70%_at_50%_50%,rgba(12,74,110,0.35),transparent_70%)] lg:backdrop-blur-0">
          <div
            aria-hidden
            className="absolute inset-0 transition-[background] duration-1000"
            style={{ background: `radial-gradient(55% 50% at 50% 45%, ${cat.colors[1]}2e, transparent 70%)` }}
          />
          <div
            aria-hidden
            data-morph="services"
            data-key={current.slug}
            data-colors={cat.colors.join(",")}
            className="absolute inset-x-0 bottom-12 top-2 lg:bottom-24 lg:top-6"
          />
          <Link
            href={servicePath(current.slug)}
            aria-label={`Open ${current.title}`}
            className="absolute inset-0 z-[1] rounded-[inherit] focus-visible:outline-2 focus-visible:outline-biolume"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 lg:p-7">
            <div className="min-w-0 text-left">
              <p className="text-eyebrow !text-[0.6rem] text-mist">Our Services</p>
              <p key={current.slug} className="mt-1 truncate font-[family-name:var(--font-display)] text-base font-semibold text-white lg:mt-2 lg:text-2xl">
                {current.title}
              </p>
            </div>
            <p className="shrink-0 font-[family-name:var(--font-mono)] text-2xl font-light tabular-nums text-white/90 lg:text-5xl">
              {String(active + 1).padStart(2, "0")}
              <span className="text-xs text-mist lg:text-lg">/{String(services.length).padStart(2, "0")}</span>
            </p>
          </div>
        </div>
      </div>

      {/* titles */}
      <ol ref={list} className="relative z-10 border-t border-white/10">
        {services.map((s, i) => (
          <li key={s.slug} data-service className="border-b border-white/10">
            <Link
              href={servicePath(s.slug)}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group grid grid-cols-[auto_1fr_auto] items-center gap-3 py-4 sm:gap-5 md:gap-8 md:py-9"
            >
              <span
                className={`font-[family-name:var(--font-mono)] text-xs tabular-nums transition-colors duration-500 ${
                  active === i ? "text-biolume" : "text-haze"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="overflow-hidden">
                <span
                  data-service-title
                  className={`block font-[family-name:var(--font-display)] text-[clamp(1rem,1.61vw,1.61rem)] font-bold leading-[0.98] [overflow-wrap:anywhere] tracking-[-0.025em] transition-[color,transform] duration-700 ease-[var(--ease-expo)] group-hover:translate-x-3 ${
                    active === i ? "text-white" : "text-foam/35"
                  }`}
                >
                  {s.title}
                </span>
                <span
                  className={`mt-2 block max-w-xl text-xs leading-relaxed text-mist md:mt-3 md:text-sm transition-all duration-700 ease-[var(--ease-expo)] ${
                    detailed || active === i ? "max-h-40 opacity-100" : "max-h-0 opacity-0 lg:max-h-0"
                  }`}
                >
                  {s.short}
                </span>
                {detailed && (
                  <span className={`link-underline mt-4 inline-block text-sm font-semibold ${active === i ? "text-biolume" : "text-foam/70"}`}>Learn More</span>
                )}
              </span>
              <span
                aria-hidden
                className={`grid h-9 w-9 place-items-center rounded-full border md:h-12 md:w-12 transition-all duration-500 ${
                  active === i ? "border-biolume bg-sea/20 text-white" : "border-white/15 text-mist"
                } group-hover:rotate-45`}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
