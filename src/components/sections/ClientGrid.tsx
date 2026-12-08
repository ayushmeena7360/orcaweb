"use client";

import { useEffect, useRef } from "react";
import type { PublicClient } from "@/lib/clients";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { ClientLogo } from "./ClientLogo";

/** Every client logo in a grid; logos rise in as they scroll into view. */
export function ClientGrid({ clients }: { clients: PublicClient[] }) {
  const root = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const items = Array.from(el.children) as HTMLElement[];
    gsap.set(items, { autoAlpha: 0, y: 30, scale: 0.96 });
    const triggers = ScrollTrigger.batch(items, {
      start: "top 92%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }),
    });
    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(items, { clearProps: "all" });
    };
  }, [clients]);

  return (
    <ul ref={root} className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 lg:grid-cols-4">
      {clients.map((c) => (
        <li key={c.id}>
          <ClientLogo c={c} className="!w-full" />
        </li>
      ))}
    </ul>
  );
}
