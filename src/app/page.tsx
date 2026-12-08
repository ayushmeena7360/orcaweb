import { AnimationController } from "@/components/layout/AnimationController";
import Image from "next/image";
import { Hero } from "@/components/sections/Hero";
import emblem from "../../public/brand/cropped-favicon.png";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { ProcessJourney } from "@/components/sections/ProcessJourney";
import { ServicesShowcase } from "@/components/sections/ServicesShowcase";
import { ClientsSection } from "@/components/sections/ClientsSection";
import { BlogCard, Certifications, CtaSection, ValuesStack } from "@/components/sections/Shared";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { Eyebrow, Glow, Marquee } from "@/components/ui/Section";
import { posts } from "@/content/blog";
import { servicePath, services } from "@/content/services";
import { home, processHome } from "@/content/site";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata = pageMeta({
  title: "OrcaWeb Digital — Dominate the Digital Ocean | Digital Marketing Agency in Indore",
  absoluteTitle: true,
  description: home.heroLine,
  path: "/",
});

export default async function Home() {
  const { home: h, sections: on } = await getSettings();
  // sections can be switched off in /admin, so number the visible ones in order
  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <>
      <OceanMorphLazy />
      <Hero sub={h.heroLine} />

      <div className="border-y border-white/[0.06] py-4 md:py-7">
        <Marquee items={services.map((s) => ({ label: s.title, href: servicePath(s.slug) }))} />
      </div>

      {/* ── About intro ── */}
      {on.intro && (
        <section id="intro" className="relative py-[clamp(2.5rem,13vh,8rem)] max-md:py-10" aria-labelledby="intro-heading">
          <Glow className="right-[-15%] top-[10%] h-[45vw] w-[45vw] bg-tide/10" />
          <div className="container-x">
            <Eyebrow index={idx()}>{home.whoWeAre.eyebrow}</Eyebrow>
            <h2 id="intro-heading" data-split="words" className="mt-4 max-w-[18ch] text-display text-[clamp(1.25rem,3.07vw,3.15rem)] md:mt-8">
              {h.whoHeading}
            </h2>
            <div className="mt-6 grid gap-5 md:mt-16 md:gap-12 lg:grid-cols-12">
              <p data-split="lines" className="text-[0.95rem] leading-relaxed text-foam/85 md:text-xl lg:col-span-6 lg:text-2xl">
                {h.whoLead}
              </p>
              <div className="space-y-4 text-sm text-mist md:space-y-6 md:text-base lg:col-span-5 lg:col-start-8">
                {h.whoBody.map((p) => (
                  <p key={p} data-reveal="up" className="leading-relaxed">
                    {p}
                  </p>
                ))}
                <div data-reveal="up">
                  <MagneticButton href="/about/" variant="outline">
                    Learn More <Arrow />
                  </MagneticButton>
                </div>
              </div>
            </div>

            <div data-reveal="clip" className="relative mt-10 overflow-hidden rounded-[1.5rem] border border-white/[0.07] bg-[linear-gradient(120deg,#05263a,#05192a_55%,#041c2e)] p-5 md:mt-24 md:rounded-[2rem] md:p-16">
              <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-aqua/25 blur-[90px]" />
              <div
                aria-hidden
                className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:56px_56px]"
              />
              <div className="relative grid items-center gap-5 md:gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
                <div>
                  {/* sonar mark: the orca emblem pinging in deep water */}
                  <div aria-hidden className="sonar relative mb-4 grid h-12 w-12 place-items-center md:mb-8 md:h-20 md:w-20">
                    <span className="sonar__ring" />
                    <span className="sonar__ring sonar__ring--2" />
                    <span className="sonar__ring sonar__ring--3" />
                    <Image src={emblem} alt="" width={44} height={44} className="relative h-7 w-7 md:h-11 md:w-11 drop-shadow-[0_0_14px_rgba(103,232,249,0.45)]" />
                  </div>
                  <h3 data-split="words" className="max-w-[16ch] text-display text-[clamp(1.15rem,2.4vw,2.2rem)]">
                    {h.builtHeading}
                  </h3>
                  {/* the three qualities named in the paragraph beside it */}
                  <ul data-stagger className="mt-4 flex flex-wrap gap-1.5 md:mt-7 md:gap-2">
                    {["Strategy-led", "Creative", "Performance-driven"].map((t) => (
                      <li key={t} data-stagger-item className="rounded-full border border-biolume/25 bg-sea/10 px-3 py-1 text-[0.68rem] font-medium md:px-4 md:py-1.5 md:text-xs tracking-wide text-glacier">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p data-reveal="up" className="text-sm leading-relaxed text-mist md:text-lg">
                    {h.builtBody}
                  </p>
                  <div data-reveal="up" className="mt-5 md:mt-8">
                    <MagneticButton href="/contact-us/">
                      Get Started <Arrow />
                    </MagneticButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Services ── */}
      {on.services && (
        <section className="relative py-[clamp(2.5rem,10vh,6rem)] max-md:py-10" aria-labelledby="services-heading">
          <div className="container-x">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-16 md:gap-8">
              <div>
                <Eyebrow index={idx()}>Our Services & Expertise</Eyebrow>
                <h2 id="services-heading" data-split="words" className="mt-4 max-w-[22ch] text-display text-[clamp(1.15rem,2.23vw,2.07rem)] md:mt-6">
                  {h.servicesIntro}
                </h2>
              </div>
              <div data-reveal="up">
                <MagneticButton href="/services/" variant="ghost">
                  View all services <Arrow />
                </MagneticButton>
              </div>
            </div>
            <ServicesShowcase services={services} />
          </div>
        </section>
      )}

      {/* ── Why choose ── */}
      {on.why && (
        <section className="relative overflow-hidden py-[clamp(2.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="why-heading">
          <Glow className="left-1/2 top-1/2 h-[50vw] w-[70vw] -translate-x-1/2 -translate-y-1/2 bg-marine/15" />
          <div className="container-x">
            <Eyebrow index={idx()}>Why Choose ORCAWEB DIGITAL</Eyebrow>
            <h2 id="why-heading" data-split="words" className="mt-4 max-w-[20ch] text-display text-[clamp(1.15rem,2.6vw,2.61rem)] md:mt-8">
              {h.whyHeading}
            </h2>
            <ul data-stagger className="mt-6 grid grid-cols-2 gap-2.5 md:mt-20 md:gap-0 md:border-t md:border-white/10 lg:grid-cols-3">
              {h.whyPoints.map((p, i) => (
                <li
                  key={p}
                  data-stagger-item
                  className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 max-md:last:odd:col-span-2 md:rounded-none md:border-0 md:border-b md:border-white/10 md:bg-transparent md:px-8 md:py-10 md:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-sea/20 to-transparent transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-y-100"
                  />
                  <span className="relative font-[family-name:var(--font-mono)] text-xs text-biolume md:text-sm">0{i + 1}</span>
                  <p className="relative mt-2 font-[family-name:var(--font-display)] text-[0.95rem] font-bold leading-[1.15] tracking-tight text-white md:mt-8 md:text-[clamp(1.15rem,1.67vw,1.53rem)] md:leading-[1.02]">{p}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {on.certifications && <Certifications index={idx()} />}

      {/* ── Process ── */}
      {on.process && (
        <section className="relative py-[clamp(2.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="process-heading">
          <div className="container-x">
            <Eyebrow index={idx()}>Our Process</Eyebrow>
            <h2 id="process-heading" data-split="words" className="mb-6 mt-4 max-w-[22ch] text-display text-[clamp(1.15rem,2.23vw,2.07rem)] md:mb-16 md:mt-6">
              {h.processHeading}
            </h2>
            <ProcessJourney steps={processHome} />
          </div>
        </section>
      )}

      {on.clients && <ClientsSection index={idx()} />}

      {on.values && <ValuesStack intro={h.valuesIntro} index={idx()} />}

      {/* ── Blog ── */}
      {on.blog && (
        <section className="relative py-[clamp(2.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="blog-heading">
          <div className="container-x">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-14 md:gap-8">
              <div>
                <Eyebrow index={idx()}>Blog</Eyebrow>
                <h2 id="blog-heading" data-split="words" className="mt-4 max-w-[20ch] text-display text-[clamp(1.15rem,2.14vw,1.98rem)] md:mt-6">
                  {h.blogHeading}
                </h2>
              </div>
              <div data-reveal="up">
                <MagneticButton href="/blog/" variant="ghost">
                  Discover More <Arrow />
                </MagneticButton>
              </div>
            </div>
            <div data-stagger className="grid gap-4 md:grid-cols-2 md:gap-10 lg:grid-cols-3">
              {posts.slice(0, 3).map((p, i) => (
                <BlogCard key={p.slug} post={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}


      <CtaSection heading={h.ctaHeading} body={h.ctaBody} />
      <AnimationController />
    </>
  );
}
