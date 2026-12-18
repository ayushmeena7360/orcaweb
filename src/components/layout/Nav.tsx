"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { navItems, site } from "@/content/site";
import { phoneHref } from "@/lib/settings/settings-shared";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { Logo } from "@/components/ui/Logo";
import { useLenis } from "./SmoothScroll";

export function Nav({ postSlugs = [], email, phone, showClients = false }: { postSlugs?: string[]; email?: string; phone?: string; showClients?: boolean }) {
  const nav = navItems(showClients);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  // transparent over the hero → solid dark after scrolling; hides on scroll down, shows on scroll up.
  // Read in a rAF and only change `hidden` on a clear move in one direction (hysteresis), so small
  // scroll jitter can't flip it back and forth — that flip-flop is what made the bar flicker.
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      setScrolled(y > 40);
      const dy = y - last;
      if (Math.abs(dy) < 8) return; // ignore jitter; keep the current state and don't advance `last`
      if (dy > 0 && y > 400) setHidden(true); // scrolling down, past the hero → hide
      else if (dy < 0) setHidden(false); // scrolling up → show
      last = y;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close menu when route changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- closing the overlay is a response to navigation
    setOpen(false);
  }, [pathname]);

  // mobile overlay animation + scroll lock + Escape to close
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const reduce = prefersReducedMotion();
    if (open) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
      gsap.set(el, { display: "flex" });
      if (!reduce) {
        gsap.fromTo(el, { clipPath: "circle(0% at 100% 0%)" }, { clipPath: "circle(150% at 100% 0%)", duration: 1, ease: "expo.inOut" });
        gsap.fromTo(
          el.querySelectorAll("[data-menu-item]"),
          { yPercent: 120 },
          { yPercent: 0, stagger: 0.06, duration: 1, ease: "expo.out", delay: 0.35 },
        );
      }
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
      window.addEventListener("keydown", onKey);
      el.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
      return () => window.removeEventListener("keydown", onKey);
    } else {
      lenis?.start();
      document.body.style.overflow = "";
      if (reduce) gsap.set(el, { display: "none" });
      else
        gsap.to(el, {
          clipPath: "circle(0% at 100% 0%)",
          duration: 0.7,
          ease: "expo.inOut",
          onComplete: () => void gsap.set(el, { display: "none" }),
        });
    }
  }, [open, lenis]);

  const trim = (p: string) => p.replace(/\/+$/, "") || "/";
  const isActive = (href: string) => {
    const h = trim(href),
      p = trim(pathname);
    if (h === "/") return p === "/";
    // blog posts live at the site root (/<slug>/), so they light up "Blog"
    if (h === "/blog" && postSlugs.includes(p.slice(1))) return true;
    return p === h || p.startsWith(h + "/");
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-sea focus:px-5 focus:py-3 focus:text-white"
      >
        Skip to content
      </a>
      <header
        data-site-chrome
        className={`fixed inset-x-0 top-0 ${open ? "z-[60]" : "z-50"} transition-[transform,background-color,border-color,backdrop-filter] duration-700 ease-[var(--ease-expo)] ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled && !open
            ? "border-b border-white/[0.06] bg-abyss/75 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <nav aria-label="Primary" className="container-x flex h-[var(--nav-h)] items-center justify-between gap-6 lg:grid lg:gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <Link href="/" aria-label={`${site.name} — home`} className="relative z-[60] shrink-0 justify-self-start">
            <Logo />
          </Link>

          <ul className="hidden items-center gap-5 lg:flex xl:gap-9">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="link-underline group relative whitespace-nowrap py-2 text-[0.78rem] font-medium uppercase tracking-[0.12em] xl:text-[0.82rem] xl:tracking-[0.16em] text-foam/70 transition-colors hover:text-white aria-[current=page]:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-3 justify-self-end">
            <div className="hidden sm:block">
              <MagneticButton href="/contact-us/" size="sm">
                Let&apos;s Talk <Arrow />
              </MagneticButton>
            </div>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative z-[60] grid h-11 w-11 place-items-center rounded-full border border-white/15 lg:hidden"
            >
              <span className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 h-px w-5 bg-white transition-all duration-500 ease-[var(--ease-expo)] ${open ? "top-1.5 rotate-45" : "top-0"}`}
                />
                <span
                  className={`absolute left-0 h-px w-5 bg-white transition-all duration-500 ease-[var(--ease-expo)] ${open ? "top-1.5 -rotate-45" : "top-3"}`}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <div
        ref={panel}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="fixed inset-0 z-[55] hidden flex-col justify-between gap-8 overflow-y-auto bg-[radial-gradient(120%_70%_at_100%_0%,#083344_0%,#05192a_45%,#020910_85%)] px-[var(--gutter)] pb-10 pt-[calc(var(--nav-h)+2rem)] lg:hidden"
      >
        <ul className="flex flex-col gap-1">
          {nav.map((item, i) => (
            <li key={item.href} className="overflow-hidden">
              <Link
                href={item.href}
                data-menu-item
                aria-current={isActive(item.href) ? "page" : undefined}
                className="flex items-baseline gap-4 py-2 text-h2 text-foam/80 aria-[current=page]:text-gradient"
              >
                <span className="text-eyebrow text-biolume/70">0{i + 1}</span>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="space-y-5 border-t border-white/10 pt-6 text-sm text-mist">
          {email && (
            <a className="block text-lg text-foam" href={`mailto:${email}`}>
              {email}
            </a>
          )}
          {phone && (
            <a className="block text-lg text-foam" href={phoneHref(phone)}>
              {phone}
            </a>
          )}
          <MagneticButton href="/contact-us/">
            Let&apos;s Talk <Arrow />
          </MagneticButton>
        </div>
      </div>
    </>
  );
}
