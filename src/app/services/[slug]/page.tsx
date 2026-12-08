import { AnimationController } from "@/components/layout/AnimationController";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/sections/PageHero";
import { Blocks, CtaSection } from "@/components/sections/Shared";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { categories, getService, servicePath, services } from "@/content/services";
import { getSettings } from "@/lib/settings";
import { phoneHref } from "@/lib/settings-shared";
import { JsonLd, abs, breadcrumbLd, pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

// Every slug is prerendered by generateStaticParams; the whole page depends on it, so there is no
// shared shell worth prefetching. Allow the segment to block on client navigation.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return {};
  return pageMeta({
    title: s.fullTitle,
    description: s.description,
    path: servicePath(s.slug),
    image: "/brand/logo-.png",
    imageAlt: s.fullTitle,
  });
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) notFound();
  const { contact } = await getSettings();
  const cat = categories[s.category];
  const idx = services.findIndex((x) => x.slug === s.slug);
  const prev = services[(idx - 1 + services.length) % services.length];
  const next = services[(idx + 1) % services.length];
  const related = services.filter((x) => x.category === s.category && x.slug !== s.slug);

  // the two opening paragraphs become the lead
  const lead = s.body.slice(0, 2);
  const rest = s.body.slice(2);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services/" },
          { name: s.fullTitle, path: servicePath(s.slug) },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: s.fullTitle,
          serviceType: s.title,
          description: s.description,
          url: abs(servicePath(s.slug)),
          provider: { "@id": abs("/#organization") },
          areaServed: ["IN", "Worldwide"],
        }}
      />
      <OceanMorphLazy />
      <PageHero
        eyebrow="Digital Marketing"
        title={s.fullTitle}
        crumbs={[
          { name: "Services", href: "/services/" },
          { name: s.title, href: servicePath(s.slug) },
        ]}
        morph={{ key: s.slug, colors: cat.colors }}
      >
        <div data-reveal="up" data-delay="0.35" className="mt-6 flex flex-wrap gap-2.5 md:mt-10 md:gap-3">
          <MagneticButton href="/contact-us/">
            Get Started <Arrow />
          </MagneticButton>
          <MagneticButton href="/lets-discuss/" variant="ghost">
            Schedule a call
          </MagneticButton>
        </div>
      </PageHero>

      <section className="relative pb-[clamp(3rem,10vh,6rem)]">
        <div className="container-x grid gap-8 md:gap-14 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-20">
          <article>
            <div className="space-y-4 border-l-2 pl-4 md:space-y-6 md:pl-10" style={{ borderColor: cat.colors[1] }}>
              {lead.map((b, i) =>
                "x" in b ? (
                  <p key={i} data-reveal="up" className="text-base leading-relaxed text-foam/90 md:text-2xl">
                    {b.x}
                  </p>
                ) : null,
              )}
            </div>
            <div data-reveal="up" className="prose-orca mt-8 max-w-3xl md:mt-14">
              <Blocks blocks={rest} />
            </div>
          </article>

          <aside className="lg:sticky lg:top-[calc(var(--nav-h)+2rem)] lg:self-start" aria-label="Service details">
            <div data-reveal="up" className="glass rounded-[1.5rem] p-5 md:rounded-[1.8rem] md:p-8">
              <p className="text-eyebrow text-biolume">{s.title}</p>
              <p className="mt-3 text-sm leading-relaxed text-mist">{s.short}</p>
              <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm">
                {contact.emails[0] && (
                  <a href={`mailto:${contact.emails[0]}`} className="link-underline block text-foam">
                    {contact.emails[0]}
                  </a>
                )}
                {contact.phones[0] && (
                  <a href={phoneHref(contact.phones[0])} className="link-underline block text-foam">
                    {contact.phones[0]}
                  </a>
                )}
              </div>
              <div className="mt-8">
                <MagneticButton href="/contact-us/" className="w-full">
                  Let&apos;s Talk <Arrow />
                </MagneticButton>
              </div>
            </div>
            {related.length > 0 && (
              <nav data-reveal="up" aria-label="Related services" className="mt-4 rounded-[1.5rem] border border-white/[0.08] p-5 md:mt-6 md:rounded-[1.8rem] md:p-8">
                <p className="text-eyebrow text-mist">Related Services</p>
                <ul className="mt-4">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link href={servicePath(r.slug)} className="group flex items-center justify-between border-b border-white/10 py-3 text-foam/85 last:border-0 hover:text-white">
                        {r.title}
                        <span aria-hidden className="transition-transform group-hover:translate-x-1" style={{ color: cat.colors[1] }}>
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>
        </div>
      </section>

      {/* prev / next */}
      <nav aria-label="More services" className="border-y border-white/[0.06]">
        <div className="container-x grid grid-cols-2">
          {[
            { label: "Previous service", s: prev, align: "pr-3" },
            { label: "Next service", s: next, align: "pl-3 text-right border-l border-white/[0.06]" },
          ].map(({ label, s: x, align }) => (
            <Link key={label} href={servicePath(x.slug)} className={`group block py-6 md:px-10 md:py-12 ${align}`}>
              <span className="text-eyebrow !text-[0.58rem] text-mist md:!text-[0.72rem]">{label}</span>
              <span className="mt-2 block font-[family-name:var(--font-display)] text-[clamp(0.92rem,2.09vw,1.81rem)] md:mt-4 font-bold leading-none tracking-tight text-foam/60 transition-colors duration-500 group-hover:text-white">
                {x.title}
              </span>
            </Link>
          ))}
        </div>
      </nav>

      <CtaSection
        heading={s.ctaHeading || "Let’s Talk About Your Goals"}
        body={s.ctaLead || "Let’s build a brand that people trust, remember, and choose."}
      />
      <AnimationController />
    </>
  );
}
