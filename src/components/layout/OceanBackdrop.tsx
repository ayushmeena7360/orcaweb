"use client";

import { useEffect, useRef } from "react";

/**
 * Site-wide sea layer behind every page. As the page scrolls you "dive": the surface light
 * fades, the water darkens, bubbles rise and marine snow drifts. Also draws the top scroll
 * progress line and (desktop) a depth gauge. Everything is CSS-driven from one `--depth`
 * variable (0 at the top, 1 at the bottom), updated once per frame while scrolling.
 */
const BUBBLES = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 4 + ((i * 7) % 9),
  dur: 11 + ((i * 5) % 9),
  delay: -((i * 3.7) % 18),
}));

const JELLIES = [
  { left: 8, size: 34, dur: 46, delay: -6, hue: "#67e8f9" },
  { left: 86, size: 46, dur: 58, delay: -30, hue: "#a78bfa" },
  { left: 64, size: 26, dur: 40, delay: -18, hue: "#22d3ee" },
];
const FISH: [number, number, number][] = [
  [0, 30, 1], [34, 18, 0.8], [40, 44, 0.9], [72, 30, 0.7], [80, 8, 0.6], [104, 50, 0.75], [118, 24, 0.85], [150, 38, 0.6], [160, 12, 0.55],
];
const MAX_DEPTH_M = 1200;

export function OceanBackdrop() {
  const root = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const d = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      el.style.setProperty("--depth", d.toFixed(4));
      if (meter.current) meter.current.textContent = String(Math.round(d * MAX_DEPTH_M)).padStart(4, "0");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    // the first-load splash has faded itself out by now: drop it from layout/compositing
    // (hidden, not removed: React owns that node)
    const splash = window.setTimeout(() => document.querySelector<HTMLElement>(".orca-intro")?.style.setProperty("display", "none"), 1000);
    // bubbles trail the mouse (fine pointers, motion allowed)
    const trail = trailRef.current;
    let last = 0;
    const onMove = (e: PointerEvent) => {
      if (!trail || e.pointerType !== "mouse" || e.timeStamp - last < 70) return;
      last = e.timeStamp;
      const b = document.createElement("span");
      const sz = 4 + Math.random() * 7;
      b.className = "ocean-trail";
      b.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${sz}px;height:${sz}px`;
      trail.appendChild(b);
      b.animate(
        [
          { transform: "translate(-50%,-50%) scale(0.4)", opacity: 0.9 },
          { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 30}px), calc(-50% - ${60 + Math.random() * 60}px)) scale(1)`, opacity: 0 },
        ],
        { duration: 1400 + Math.random() * 600, easing: "cubic-bezier(.2,.7,.3,1)" },
      ).onfinish = () => b.remove();
    };
    const motionOK = !matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(pointer: fine)").matches;
    if (motionOK) addEventListener("pointermove", onMove, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(splash);
    };
  }, []);

  return (
    <div ref={root} className="ocean-backdrop" style={{ "--depth": 0 } as React.CSSProperties}>
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        {/* water column: shallow teal → abyss */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#05243a_0%,#03111c_45%,#020910_100%)]" />
        {/* surface light, fades as you dive */}
        <div className="ocean-surface absolute inset-x-0 top-0 h-[70vh]" />
        <div className="ocean-rays opacity-[calc(0.55-var(--depth)*0.55)]" />
        {/* caustic shimmer */}
        <div className="ocean-caustics absolute inset-0" />
        {/* marine snow */}
        <div className="ocean-snow absolute inset-0" />
        <div className="ocean-snow ocean-snow--far absolute inset-0" />
        {/* rising bubbles */}
        {BUBBLES.map((b, i) => (
          <span
            key={i}
            className="ocean-bubble"
            style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}
          />
        ))}
        {/* jellyfish drifting up, pulsing */}
        {JELLIES.map((j, i) => (
          <svg
            key={i}
            viewBox="0 0 60 90"
            className="ocean-jelly"
            style={{ left: `${j.left}%`, width: j.size, animationDuration: `${j.dur}s, 3.2s`, animationDelay: `${j.delay}s, ${i * 0.7}s` }}
          >
            <defs>
              <radialGradient id={`jg${i}`} cx="50%" cy="35%" r="60%">
                <stop offset="0" stopColor="#eefcff" stopOpacity="0.9" />
                <stop offset="0.5" stopColor={j.hue} stopOpacity="0.55" />
                <stop offset="1" stopColor={j.hue} stopOpacity="0" />
              </radialGradient>
            </defs>
            <path d="M6 30C6 14 17 4 30 4s24 10 24 26c-4 3-9 4-12 2-3 3-8 3-12 0-4 3-9 3-12 0-3 2-8 1-12-2Z" fill={`url(#jg${i})`} />
            <g fill="none" stroke={j.hue} strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round">
              <path d="M14 33c-2 12 4 20 0 34" />
              <path d="M24 35c2 14-3 24 1 40" />
              <path d="M36 35c-2 14 3 24-1 40" />
              <path d="M46 33c2 12-4 20 0 34" />
            </g>
          </svg>
        ))}
        {/* a small school of fish crossing now and then */}
        <svg viewBox="0 0 220 80" className="ocean-school" aria-hidden>
          {FISH.map((f, i) => (
            <path
              key={i}
              transform={`translate(${f[0]} ${f[1]}) scale(${f[2]})`}
              d="M0 6c6-6 16-6 22 0-6 6-16 6-22 0Zm22 0 6-5v10Z"
              fill="#a5f3fc"
              fillOpacity="0.5"
            />
          ))}
        </svg>
        {/* sea floor: a soft sandbank that fades in at the very bottom of the page */}
        <div className="ocean-floor absolute inset-x-0 bottom-0 h-[16vh]">
          <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d="M0 110C220 92 420 122 700 106s520-26 740-2V160H0Z" fill="#041826" />
            <path d="M0 136c260-14 480 6 760-4s440-16 680 2V160H0Z" fill="#03111c" />
          </svg>
        </div>
        {/* deeper = darker */}
        <div className="absolute inset-0 bg-[#01060b] opacity-[calc(var(--depth)*0.55)] will-change-[opacity]" />
      </div>

      <div ref={trailRef} aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" />

      {/* scroll progress */}
      <div aria-hidden data-site-chrome className="pointer-events-none fixed inset-x-0 top-0 z-[61] h-[2px]">
        <div className="h-full origin-left scale-x-[var(--depth)] bg-[linear-gradient(90deg,#22d3ee,#67e8f9,#2563eb)] shadow-[0_0_12px_#22d3ee]" />
      </div>

      {/* depth gauge (desktop) */}
      <div aria-hidden data-site-chrome className="pointer-events-none fixed bottom-8 left-5 z-40 hidden flex-col items-center gap-2 xl:flex">
        <span className="font-mono text-[0.55rem] tracking-[0.3em] text-haze [writing-mode:vertical-rl]">DEPTH</span>
        <div className="relative h-24 w-px bg-white/10">
          <div className="absolute inset-x-0 top-0 h-full origin-top scale-y-[var(--depth)] bg-biolume" />
          <span className="absolute -left-[3px] top-[calc(var(--depth)*100%)] h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-biolume shadow-[0_0_10px_#67e8f9]" />
        </div>
        <span className="font-mono text-[0.6rem] text-mist">
          <span ref={meter}>0000</span>m
        </span>
      </div>
    </div>
  );
}
