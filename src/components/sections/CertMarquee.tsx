"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { certifications } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

/**
 * Certification logos drifting in two rows (opposite directions). Scrolling speeds them up,
 * flips them to follow the scroll direction, and skews them slightly with scroll velocity.
 */
export function CertMarquee() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const rows = gsap.utils.toArray<HTMLElement>("[data-cert-track]", el);
      const tweens = rows.map((row, i) =>
        gsap.fromTo(row, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 26 + i * 6, ease: "none", repeat: -1 }),
      );
      const skew = gsap.quickTo(rows, "skewX", { duration: 0.6, ease: "power3" });
      let dir = 1;
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const v = self.getVelocity();
          if (self.direction !== dir) dir = self.direction;
          const boost = 1 + Math.min(Math.abs(v) / 250, 5);
          tweens.forEach((t) => gsap.to(t, { timeScale: dir * boost, duration: 0.25, overwrite: true }));
          skew(gsap.utils.clamp(-8, 8, v / -180));
          // ease back to cruising speed when the scroll stops
          gsap.delayedCall(0.3, () => {
            tweens.forEach((t) => gsap.to(t, { timeScale: dir, duration: 1.2, overwrite: true }));
            skew(0);
          });
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const card = (c: (typeof certifications)[number], hidden: boolean, k: string) => (
    <li key={k} aria-hidden={hidden || undefined} className="w-[34vw] shrink-0 px-1.5 md:px-2 sm:w-[30vw] md:w-[22vw] lg:w-[17vw]">
      <div className="group rounded-xl border border-white/[0.08] bg-white/[0.03] p-1.5 md:rounded-2xl md:p-2.5 transition-colors duration-500 hover:border-biolume/40">
        <div className="relative aspect-[9/5] overflow-hidden rounded-xl bg-white">
          <Image src={c.src} alt={hidden ? "" : `${c.name} certification`} fill sizes="(min-width:1024px) 17vw, 44vw" className="object-contain p-2" />
        </div>
        <p className="mt-2 px-1 text-eyebrow !text-[0.58rem] text-mist group-hover:text-foam">{c.name}</p>
      </div>
    </li>
  );

  // each track holds the list twice (×2 for wide screens) so −50% loops seamlessly
  const row = (offset: number) => {
    const list = [...certifications.slice(offset), ...certifications.slice(0, offset)];
    const loop = [...list, ...list];
    return [...loop, ...loop].map((c, i) => card(c, i >= certifications.length, `${c.name}-${i}`));
  };

  return (
    <div ref={root} className="mt-6 space-y-2 md:mt-10 md:space-y-3 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <ul data-cert-track className="flex w-max will-change-transform">
        {row(0)}
      </ul>
      <ul data-cert-track className="flex w-max will-change-transform">
        {row(2)}
      </ul>
    </div>
  );
}
