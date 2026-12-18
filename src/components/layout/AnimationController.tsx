"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from "@/lib/gsap";

/**
 * One controller per page, rendered as the last child of each page.tsx: its effect then runs only after that
 * page segment (its own Suspense boundary) has hydrated, so the inline styles it adds never cause a mismatch. Server components opt into motion with
 * data attributes, so no section needs to ship its own animation JS:
 *
 *  data-split="lines|words|chars"  split-text reveal (masked lines)
 *  data-split-now                   play on load instead of on scroll (hero copy)
 *  data-reveal="up|fade|scale|clip" single element reveal
 *  data-stagger                     children marked [data-stagger-item] reveal in sequence
 *  data-parallax="0.2"              scrubbed vertical drift (fraction of element height)
 *  data-delay="0.2"                 extra delay in seconds
 */
export function AnimationController() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    // Scope to this page only: Next keeps recently visited pages mounted (hidden) for instant back
    // navigation, and their elements must not be split or animated a second time.
    const scope = marker.current?.parentElement ?? document.body;
    const q = (sel: string) => Array.from(scope.querySelectorAll<HTMLElement>(sel));
    if (prefersReducedMotion()) {
      root.classList.remove("js-anim");
      return;
    }
    (window as unknown as { __orcaAnim?: boolean }).__orcaAnim = true;

    const splits: SplitText[] = [];
    let ctx: gsap.Context | undefined;

    // Wait for fonts so line breaks are measured on the final typeface.
    const run = () => {
      ctx = gsap.context(() => {
        const vis = { visibility: "visible" };

        q("[data-split]").forEach((el) => {
          const mode = (el.dataset.split || "words") as "lines" | "words" | "chars";
          const delay = parseFloat(el.dataset.delay || "0");
          const now = el.hasAttribute("data-split-now");
          const split = SplitText.create(el, {
            type: mode === "chars" ? "lines,words,chars" : mode === "words" ? "lines,words" : "lines",
            linesClass: "split-line",
            wordsClass: "split-word",
            charsClass: "split-char",
            mask: "lines",
            aria: "auto",
          });
          splits.push(split);
          const targets = mode === "chars" ? split.chars : mode === "words" ? split.words : split.lines;
          gsap.set(el, vis);
          gsap.from(targets, {
            yPercent: 115,
            rotate: mode === "lines" ? 0 : 4,
            duration: mode === "chars" ? 1.1 : 1.25,
            stagger: mode === "chars" ? 0.022 : mode === "words" ? 0.045 : 0.1,
            delay,
            ease: "expo.out",
            scrollTrigger: now ? undefined : { trigger: el, start: "top 88%", once: true },
            // hand the text back to normal layout once revealed, so line breaks reflow
            // with the screen (rotation, resize) instead of staying frozen
            onComplete: () => split.revert(),
          });
        });

        q("[data-reveal]").forEach((el) => {
          const kind = el.dataset.reveal || "up";
          const delay = parseFloat(el.dataset.delay || "0");
          const st = { trigger: el, start: "top 90%", once: true };
          gsap.set(el, vis);
          if (kind === "clip") {
            gsap.fromTo(
              el,
              { clipPath: "inset(18% 12% 18% 12% round 28px)", scale: 1.06 },
              { clipPath: "inset(0% 0% 0% 0% round 28px)", scale: 1, duration: 1.6, delay, ease: "expo.out", scrollTrigger: st },
            );
          } else if (kind === "scale") {
            gsap.from(el, { scale: 0.88, autoAlpha: 0, duration: 1.4, delay, scrollTrigger: st });
          } else if (kind === "fade") {
            gsap.from(el, { autoAlpha: 0, duration: 1.4, delay, ease: "power2.out", scrollTrigger: st });
          } else {
            gsap.from(el, { y: 60, autoAlpha: 0, duration: 1.3, delay, scrollTrigger: st });
          }
        });

        q("[data-stagger]").forEach((el) => {
          const items = el.querySelectorAll<HTMLElement>("[data-stagger-item]");
          if (!items.length) return;
          gsap.set(el, vis);
          gsap.from(items, {
            y: 50,
            autoAlpha: 0,
            duration: 1.2,
            stagger: 0.08,
            delay: parseFloat(el.dataset.delay || "0"),
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
        });

        q("[data-parallax]").forEach((el) => {
          const speed = parseFloat(el.dataset.parallax || "0.15");
          gsap.fromTo(
            el,
            { yPercent: -speed * 100 },
            {
              yPercent: speed * 100,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });
      });
      ScrollTrigger.refresh();
    };

    // Wait for fonts so split-text line breaks are measured on the final typeface — but cap the
    // wait at 800ms so a slow web-font download can't keep the page hidden. Split text reverts to
    // normal layout once revealed, so any line breaks measured early still reflow to the real font.
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 800)),
      ]).then(() => !cancelled && run());
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ctx?.revert();
      splits.forEach((s) => s.revert());
    };
  }, []);

  return <span ref={marker} hidden />;
}
