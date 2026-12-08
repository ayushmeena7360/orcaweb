import Link from "next/link";
/** Shared section primitives (server components). */

export function Eyebrow({ index, children, className = "" }: { index?: string; children: React.ReactNode; className?: string }) {
  return (
    <p data-reveal="fade" className={`text-eyebrow flex items-center gap-3 text-biolume ${className}`}>
      {index && <span className="text-mist/60">{index}</span>}
      <span aria-hidden className="h-px w-8 bg-gradient-to-r from-biolume to-transparent" />
      {children}
    </p>
  );
}

export function Heading({
  as: Tag = "h2",
  children,
  className = "",
  split = "words",
}: {
  as?: "h1" | "h2" | "h3";
  children: React.ReactNode;
  className?: string;
  split?: "lines" | "words" | "chars";
}) {
  return (
    <Tag data-split={split} className={`text-display text-[clamp(1.53rem,2.98vw,2.92rem)] ${className}`}>
      {children}
    </Tag>
  );
}

export function Glow({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`pointer-events-none absolute -z-10 rounded-full blur-[110px] ${className}`} />;
}

/** Infinite marquee band (CSS-only, pauses for reduced motion via global rule). */
export function Marquee({ items, className = "" }: { items: (string | { label: string; href: string })[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <li key={i} className="flex items-center whitespace-nowrap">
          {typeof t === "string" ? (
            <span className="px-5 text-display text-[clamp(1.05rem,2.33vw,2.03rem)] text-foam/90 md:px-8">{t}</span>
          ) : (
            <Link
              href={t.href}
              tabIndex={hidden ? -1 : undefined}
              className="px-5 text-display text-[clamp(1.05rem,2.33vw,2.03rem)] text-foam/90 md:px-8 transition-colors duration-300 hover:text-biolume"
            >
              {t.label}
            </Link>
          )}
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 text-biolume md:h-6 md:w-6">
            <path fill="currentColor" d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
          </svg>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className}`}>
      <div className="flex w-max animate-[marquee_40s_linear_infinite] hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
