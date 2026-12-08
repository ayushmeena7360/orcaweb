"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap, isCoarsePointer, prefersReducedMotion } from "@/lib/gsap";

type Variant = "primary" | "ghost" | "outline";

const styles: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-marine via-aqua to-sea text-white shadow-[0_0_40px_-6px_rgba(34,211,238,0.75)] hover:shadow-[0_0_60px_-4px_rgba(34,211,238,0.95)]",
  ghost: "glass text-foam hover:border-biolume/50",
  outline: "border border-white/20 text-foam hover:border-biolume hover:text-white",
};

/** Magnetic pill button. Renders a Next <Link> for internal hrefs, <a> for external/mailto/tel, <button> otherwise. */
export function MagneticButton({
  href,
  children,
  variant = "primary",
  className = "",
  strength = 0.35,
  type,
  disabled,
  onClick,
  ariaLabel,
}: {
  href?: string;
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
  strength?: number;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const wrap = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el || isCoarsePointer() || prefersReducedMotion()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.8, ease: "elastic.out(1, 0.4)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.8, ease: "elastic.out(1, 0.4)" });
    const ixTo = gsap.quickTo(inner.current, "x", { duration: 0.8, ease: "elastic.out(1, 0.4)" });
    const iyTo = gsap.quickTo(inner.current, "y", { duration: 0.8, ease: "elastic.out(1, 0.4)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      xTo(dx * strength);
      yTo(dy * strength);
      ixTo(dx * strength * 0.35);
      iyTo(dy * strength * 0.35);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
      ixTo(0);
      iyTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);

  const cls = `group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-[0.8rem] font-semibold md:gap-3 md:px-7 md:py-4 md:text-sm tracking-wide transition-[box-shadow,border-color,color,opacity] duration-500 disabled:opacity-50 disabled:pointer-events-none ${styles[variant]} ${className}`;

  const content = (
    <>
      <span
        aria-hidden
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-[var(--ease-expo)] group-hover/btn:translate-x-full"
      />
      <span ref={inner} className="relative z-10 inline-flex items-center gap-2 md:gap-3">
        {children}
      </span>
    </>
  );

  let node: React.ReactNode;
  if (href && href.startsWith("/")) {
    node = (
      <Link href={href} className={cls} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </Link>
    );
  } else if (href) {
    const external = href.startsWith("http");
    node = (
      <a
        href={href}
        className={cls}
        aria-label={ariaLabel}
        onClick={onClick}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </a>
    );
  } else {
    node = (
      <button type={type ?? "button"} className={cls} disabled={disabled} onClick={onClick} aria-label={ariaLabel}>
        {content}
      </button>
    );
  }

  return (
    <span ref={wrap} className="inline-block will-change-transform">
      {node}
    </span>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`h-3.5 w-3.5 md:h-4 md:w-4 transition-transform duration-500 ease-[var(--ease-expo)] group-hover/btn:translate-x-1 group-hover/btn:-translate-y-0.5 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
