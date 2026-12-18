"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { icons } from "@/content/serviceIcons";
import { categories, servicePath, type Service } from "@/content/services";
import { ScrollTrigger } from "@/lib/gsap";
import { ServiceStage } from "./ServiceStage";

/**
 * Services page: every service. Large screens: the list scrolls beside a sticky stage where the
 * particle layer forms the current service's icon. Phones and tablets: plain cards with the same
 * icons, so no text ever slides under a pinned panel.
 */
export function ServicesShowcase({ services }: { services: Service[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>("[data-service]") ?? []);
    const sts = items.map((item, i) =>
      ScrollTrigger.create({
        trigger: item,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (s) => s.isActive && setActive(i),
        // a fast jump can skip every row: settle on the first / last one
        onLeave: () => i === items.length - 1 && setActive(i),
        onLeaveBack: () => i === 0 && setActive(i),
      }),
    );
    // mobile/tablet: a thin bar that shows how far through the list you have scrolled
    const progress = list.current
      ? ScrollTrigger.create({
          trigger: list.current,
          start: "top 78%",
          end: "bottom 65%",
          onUpdate: (s) => bar.current && (bar.current.style.transform = `scaleX(${s.progress.toFixed(3)})`),
        })
      : null;
    return () => {
      sts.forEach((s) => s.kill());
      progress?.kill();
    };
  }, []);

  return (
    <div data-morph-zone="services" className="relative lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
      {/* mobile/tablet scroll-progress for the services list */}
      <div
        aria-hidden
        className="sticky top-[calc(var(--nav-h)+0.4rem)] z-20 mb-5 h-[3px] overflow-hidden rounded-full bg-white/10 lg:hidden"
      >
        <div ref={bar} className="h-full origin-left bg-gradient-to-r from-biolume to-sea shadow-[0_0_10px_#22d3ee]" style={{ transform: "scaleX(0)" }} />
      </div>
      <div className="sticky top-[calc(var(--nav-h)+1rem)] hidden h-[calc(100svh-var(--nav-h)-2rem)] self-start lg:block">
        <ServiceStage service={services[active]} n={active + 1} total={services.length} className="h-full" />
      </div>

      <ol ref={list} className="grid gap-4 md:grid-cols-2 md:gap-5 lg:block lg:border-t lg:border-white/10">
        {services.map((s, i) => {
          const on = active === i;
          const icon = icons[s.slug];
          return (
            <li key={s.slug} data-service className="max-lg:rounded-card max-lg:border max-lg:border-white/[0.08] max-lg:bg-white/[0.03] lg:border-b lg:border-white/10">
              <Link
                href={servicePath(s.slug)}
                className="group flex h-full flex-col p-6 md:p-7 lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-7 lg:px-0 lg:py-10"
              >
                <span className="mb-5 flex items-center justify-between lg:hidden">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-sea/10" style={{ color: categories[s.category].colors[1] }}>
                    {icon && (
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill={icon.mode === "fill" ? "currentColor" : "none"}
                        fillRule="evenodd"
                        stroke={icon.mode === "stroke" ? "currentColor" : "none"}
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {icon.paths.map((d) => (
                          <path key={d} d={d} />
                        ))}
                      </svg>
                    )}
                  </span>
                  <span className="text-tag text-haze">{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className={`hidden font-[family-name:var(--font-mono)] text-xs tabular-nums transition-colors duration-500 lg:block ${on ? "text-biolume" : "text-haze"}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={`text-h3 text-white transition-colors duration-500 ${on ? "" : "lg:text-foam/60 lg:group-hover:text-foam/90"}`}>{s.title}</span>
                  <span className="mt-3 max-w-xl text-copy text-mist">{s.short}</span>
                  <span className={`mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-biolume transition-colors duration-500 ${on ? "" : "lg:text-foam/70"}`}>
                    Learn more <span aria-hidden>→</span>
                  </span>
                </span>
                <span
                  aria-hidden
                  className={`hidden h-11 w-11 place-items-center rounded-full border transition-all duration-500 group-hover:rotate-45 lg:grid ${
                    on ? "border-biolume bg-sea/20 text-white" : "border-white/15 text-mist"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
