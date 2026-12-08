import Link from "next/link";
import { LazyScene } from "@/components/three/LazyScene";
import type { SceneProps } from "@/components/three/Scenes";

/** Inner-page hero: breadcrumb, oversized split-text title, optional particle form. */
export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs = [],
  scene,
  morph,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  crumbs?: { name: string; href: string }[];
  scene?: Omit<SceneProps, "className">;
  /** anchor for the page's dot-particle layer (OceanMorph): a service slug, a page icon key or "orca" */
  morph?: { key: string; colors: readonly string[] };
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden pb-[clamp(2rem,8vh,5rem)] pt-[calc(var(--nav-h)+clamp(2rem,10vh,7rem))]">
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(70%_45%_at_65%_-5%,rgba(103,232,249,0.22),transparent_70%),radial-gradient(60%_70%_at_80%_30%,rgba(8,145,178,0.28),transparent_65%),linear-gradient(180deg,#05293f_0%,#03172a_45%,#020910_100%)]" />
      <div aria-hidden className="ocean-rays -z-20 opacity-70" />
      {scene && <LazyScene {...scene} eager className="absolute inset-y-0 right-0 -z-10 w-full opacity-70 lg:w-[55%] lg:opacity-100" />}
      {morph && (
        <div
          aria-hidden
          data-morph="icon"
          data-key={morph.key}
          data-colors={morph.colors.join(",")}
          className="pointer-events-none absolute inset-x-0 top-[calc(var(--nav-h)+0.5rem)] h-[24svh] lg:inset-x-auto lg:right-[5%] lg:top-1/2 lg:h-[62%] lg:w-[38%] lg:-translate-y-[42%]"
        />
      )}
      <div className="container-x">
        {/* phones: room above the title for the icon */}
        {morph && <div aria-hidden className="-mt-[clamp(1.5rem,6vh,4rem)] h-[22svh] lg:hidden" />}
        <nav aria-label="Breadcrumb" data-reveal="fade" className="text-eyebrow mb-5 text-mist md:mb-10">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-white">
                Home
              </Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-2">
                <span aria-hidden className="text-biolume">/</span>
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-foam">
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.href} className="hover:text-white">
                    {c.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <p data-reveal="fade" className="text-eyebrow mb-4 flex items-center gap-3 text-biolume md:mb-6">
          <span aria-hidden className="h-px w-8 bg-biolume" />
          {eyebrow}
        </p>
        <h1 data-split="chars" data-split-now className="max-w-[16ch] text-display text-[clamp(1.3rem,3.25vw,3.82rem)]">
          {title}
        </h1>
        {intro && (
          <p data-reveal="up" data-delay="0.3" className="mt-5 max-w-2xl text-sm leading-relaxed text-mist md:mt-10 md:text-xl">
            {intro}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
