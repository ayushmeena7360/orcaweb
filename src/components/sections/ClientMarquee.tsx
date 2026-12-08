"use client";

import { useEffect, useRef } from "react";
import type { PublicClient } from "@/lib/clients";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { ClientLogo } from "./ClientLogo";
import Link from "next/link";

/**
 * Client logos gliding sideways. One row for a short list, two opposite rows for a long one.
 * Scrolling speeds the rows up and flips them with the scroll direction; hovering a row
 * slows it to a stop so a logo is easy to click. Each logo opens its work link.
 */
export function ClientMarquee({ clients, index, allHref }: { clients: PublicClient[]; index?: string; allHref?: string }) {
  const root = useRef<HTMLDivElement>(null);

  const rows: PublicClient[][] = clients.length >= 8 ? [clients.filter((_, i) => i % 2 === 0), clients.filter((_, i) => i % 2 === 1)] : [clients];

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // entrance: this section streams in after the page, so it animates itself (the
      // page-wide reveal script would touch it before React hydrates it)
      gsap.from(["[data-clients-head] > *", "[data-client-row]", "[data-clients-all]"], {
        y: 28,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
      });

      const tracks = gsap.utils.toArray<HTMLElement>("[data-client-track]", el);
      const tweens = tracks.map((t, i) => gsap.fromTo(t, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: Math.max(18, t.children.length * 2.6), ease: "none", repeat: -1 }));
      let dir = 1;
      const hovered = new Set<number>();
      const cruise = (i: number) => (hovered.has(i) ? 0 : dir);

      tracks.forEach((t, i) => {
        const wrap = t.parentElement!;
        wrap.addEventListener("pointerenter", () => {
          hovered.add(i);
          gsap.to(tweens[i], { timeScale: 0, duration: 0.8, ease: "power2.out", overwrite: true });
        });
        wrap.addEventListener("pointerleave", () => {
          hovered.delete(i);
          gsap.to(tweens[i], { timeScale: dir, duration: 1, ease: "power2.in", overwrite: true });
        });
      });

      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => tweens.forEach((t) => (self.isActive ? t.resume() : t.pause())),
        onUpdate: (self) => {
          dir = self.direction;
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 4);
          tweens.forEach((t, i) => !hovered.has(i) && gsap.to(t, { timeScale: dir * boost, duration: 0.25, overwrite: true }));
          gsap.delayedCall(0.35, () => tweens.forEach((t, i) => gsap.to(t, { timeScale: cruise(i), duration: 1.2, overwrite: true })));
        },
      });
    }, el);
    return () => ctx.revert();
  }, [clients]);

  const card = (c: PublicClient, copy: boolean, key: string) => (
    <li key={key} aria-hidden={copy || undefined} className="shrink-0 px-2.5 md:px-3.5">
      <ClientLogo c={c} copy={copy} />
    </li>
  );

  // repeat the list until one half of the track is wider than a big screen, then double it
  // so that sliding by −50% loops without a seam
  const track = (list: PublicClient[]) => {
    const reps = Math.max(1, Math.ceil(8 / list.length));
    const half = Array.from({ length: reps }, () => list).flat();
    return [...half, ...half].map((c, i) => card(c, i >= list.length, `${c.id}-${i}`));
  };

  return (
    <div ref={root}>
      <div data-clients-head className="container-x text-center">
        <p className="text-eyebrow flex items-center justify-center gap-3 text-biolume">
          {index && <span className="text-mist/60">{index}</span>}
          <span aria-hidden className="h-px w-8 bg-gradient-to-r from-biolume to-transparent" />
          Our Clients
        </p>
        <h2 id="clients-heading" className="mx-auto mt-4 max-w-3xl text-display text-[clamp(1.15rem,2.33vw,2.16rem)] md:mt-6">
          Brands We’ve Worked With
        </h2>
      </div>
      <div className="mt-6 space-y-1 md:mt-16 md:space-y-4">
        {rows.map((list, r) => (
          <div key={r} data-client-row className="overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
            <ul data-client-track className="flex w-max will-change-transform">
              {track(list)}
            </ul>
          </div>
        ))}
      </div>
      {allHref && (
        <div data-clients-all className="mt-6 text-center md:mt-10">
          <Link href={allHref} className="group inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-[0.8rem] font-medium text-foam md:px-6 md:py-3 md:text-sm transition-colors hover:border-biolume/50 hover:text-white">
            View all clients
            <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">→</span>
          </Link>
        </div>
      )}
    </div>
  );
}
