import { AnimationController } from "@/components/layout/AnimationController";
import Image from "next/image";
import { PageHero } from "@/components/sections/PageHero";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { ProcessJourney } from "@/components/sections/ProcessJourney";
import { CtaSection, ValuesStack } from "@/components/sections/Shared";
import { LazyScene } from "@/components/three/LazyScene";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { Eyebrow, Glow, Marquee } from "@/components/ui/Section";
import { about, founder, processAbout, site } from "@/content/site";
import { JsonLd, breadcrumbLd, pageMeta } from "@/lib/seo";
import founderImg from "../../../public/brand/founder-owd.png";

export const metadata = pageMeta({
  title: "About",
  description: about.metaDescription,
  path: "/about/",
  image: "/brand/founder-owd.png",
  imageAlt: "sarthak soni",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about/" }])} />
      <OceanMorphLazy />
      <PageHero eyebrow="About" title="ORCAWEB DIGITAL" crumbs={[{ name: "About", href: "/about/" }]} intro={about.whoWeAre.body} morph={{ key: "orca", colors: ["#0b5a96", "#33c2f0", "#b8f4ff"] }} />

      {/* Who we are */}
      <section className="relative py-[clamp(3rem,10vh,6rem)] max-md:py-10" aria-labelledby="who-heading">
        <div className="container-x">
          <Eyebrow index="01">Who We Are</Eyebrow>
          <h2 id="who-heading" data-split="words" className="mt-4 max-w-[24ch] font-[family-name:var(--font-display)] text-[clamp(1.1rem,1.95vw,1.8rem)] md:mt-8 font-bold leading-[1.08] tracking-tight">
            {about.whoWeAre.heading}
          </h2>
        </div>
      </section>

      {/* Founder */}
      <section className="relative py-[clamp(2.5rem,8vh,5rem)] max-md:py-10" aria-labelledby="founder-heading">
        <Glow className="left-[5%] top-[20%] h-[30vw] w-[30vw] bg-sea/25" />
        <div className="container-x grid items-center gap-6 md:gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div data-reveal="clip" className="relative mx-auto w-full max-w-[16rem] overflow-hidden rounded-[1.5rem] md:max-w-md md:rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,#06304a,#03121e)]">
            <Image src={founderImg} alt={`${founder.name}, ${founder.role}`} sizes="(min-width:1024px) 36vw, 90vw" className="h-auto w-full" placeholder="blur" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-abyss/90 to-transparent" />
            <ul className="absolute bottom-5 left-5 flex gap-2">
              {founder.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 bg-abyss/60 px-4 py-2 text-xs text-foam backdrop-blur transition-colors hover:border-biolume">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Eyebrow index="02">{founder.role}</Eyebrow>
            <h2 id="founder-heading" data-split="chars" className="mt-4 text-display text-[clamp(1.35rem,2.6vw,2.7rem)] md:mt-6">
              {founder.name}
            </h2>
            <p data-split="lines" className="mt-4 text-sm leading-relaxed text-foam/80 md:mt-10 md:text-xl">
              {founder.bio}
            </p>
          </div>
        </div>
      </section>

      {/* Philosophy + values */}
      <ValuesStack intro={about.philosophy} index="03" />

      {/* Process */}
      <section className="relative py-[clamp(3.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="process-heading">
        <div className="container-x">
          <Eyebrow index="04">Our Process</Eyebrow>
          <h2 id="process-heading" data-split="words" className="mb-6 mt-4 max-w-[22ch] text-display text-[clamp(1.15rem,2.23vw,2.07rem)] md:mb-16 md:mt-6">
            Our proven process turns ideas into performance and strategy into measurable growth.
          </h2>
          <ProcessJourney steps={processAbout} />
        </div>
      </section>

      {/* Team */}
      <section className="relative py-[clamp(3.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="team-heading">
        <div className="container-x">
          <div className="grid gap-4 md:gap-8 lg:grid-cols-2 lg:items-end">
            <div>
              <Eyebrow index="05">Our Team</Eyebrow>
              <h2 id="team-heading" data-split="words" className="mt-4 text-display text-[clamp(1.2rem,2.79vw,2.7rem)] md:mt-6">
                {about.team.heading}
              </h2>
            </div>
            <p data-reveal="up" className="max-w-md text-sm leading-relaxed text-mist md:text-lg lg:justify-self-end">
              {about.team.intro}
            </p>
          </div>
          <ul data-stagger className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-white/[0.08] md:mt-16 md:rounded-[2rem] lg:grid-cols-4">
            {about.team.roles.map((r, i) => (
              <li key={r.title} data-stagger-item className="group relative bg-abyss p-4 transition-colors md:p-8 duration-700 hover:bg-[#0e0b22]">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-biolume to-tide transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-x-100" />
                <span className="font-[family-name:var(--font-mono)] text-xs text-biolume">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-[0.95rem] font-bold leading-tight tracking-tight text-white md:mt-6 md:text-xl">{r.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-mist md:mt-4 md:text-sm">{r.body}</p>
              </li>
            ))}
          </ul>
          <p data-reveal="up" className="mt-5 inline-flex items-center gap-3 rounded-full border border-white/10 px-4 py-2 text-xs text-foam md:mt-8 md:px-5 md:py-3 md:text-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-[pulse-ring_2s_ease-out_infinite] rounded-full bg-emerald-400" />
              <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {about.team.support}
          </p>
        </div>
      </section>

      {/* Meaning behind ORCA */}
      <section className="relative isolate overflow-hidden py-[clamp(3.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="orca-heading">
        <div className="container-x grid items-center gap-4 md:gap-10 lg:grid-cols-2">
          <div className="relative order-2 h-[34vh] min-h-[240px] md:h-[52vh] md:min-h-[340px] lg:order-1 lg:h-[78vh]">
            <div aria-hidden className="absolute inset-[18%] rounded-full bg-tide/20 blur-[90px]" />
            <LazyScene variant="orca" className="absolute inset-0" />
            <p className="absolute bottom-2 left-0 text-eyebrow text-mist/70">Intelligence · Coordination · Dominance</p>
          </div>
          <div className="order-1 lg:order-2">
            <Eyebrow index="06">The Meaning Behind ORCA</Eyebrow>
            <h2 id="orca-heading" data-split="words" className="mt-4 md:mt-6 text-display text-[clamp(1.3rem,1.58vw,1.8rem)]">
              {about.orca.sub}
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-mist md:mt-10 md:space-y-6 md:text-lg">
              {about.orca.body.map((p) => (
                <p key={p} data-reveal="up">
                  {p}
                </p>
              ))}
            </div>
            <div data-reveal="up" className="mt-6 md:mt-10">
              <MagneticButton href={about.orca.link} variant="outline">
                Know more about the name <Arrow />
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      {/* Tagline */}
      <section className="relative overflow-hidden py-[clamp(3.5rem,11vh,7rem)] max-md:py-10" aria-labelledby="tagline-heading">
        <div className="border-y border-white/[0.06] py-4 md:py-8">
          <Marquee items={[site.tagline, site.subTagline]} />
        </div>
        <div className="container-x mt-10 grid gap-5 md:mt-24 md:gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow index="07">Our Tagline</Eyebrow>
            <h2 id="tagline-heading" data-split="words" className="mt-4 text-display text-[clamp(1.25rem,2.33vw,2.25rem)] md:mt-6">
              Dominate the <span className="text-gradient">Digital Ocean</span>
            </h2>
            <p data-reveal="up" className="mt-3 font-[family-name:var(--font-display)] text-base font-semibold text-biolume md:mt-6 md:text-xl">
              {site.subTagline}
            </p>
          </div>
          <div className="space-y-3 text-sm leading-relaxed text-mist md:space-y-6 md:text-lg lg:col-span-6 lg:col-start-7">
            {about.tagline.body.map((p) => (
              <p key={p} data-reveal="up">
                {p}
              </p>
            ))}
          </div>
        </div>

        <div className="container-x mt-8 grid gap-3 md:mt-24 md:grid-cols-2 md:gap-5">
          {[
            { k: "Mission", v: about.mission },
            { k: "Vision", v: about.vision },
          ].map((m, i) => (
            <div
              key={m.k}
              data-reveal="up"
              data-delay={String(i * 0.12)}
              className="group relative overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-[linear-gradient(150deg,#160d38,#090914_70%)] p-5 md:rounded-[2rem] md:p-14"
            >
              <div aria-hidden className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-aqua/20 blur-[80px] transition-transform duration-1000 group-hover:scale-125" />
              <h3 className="text-eyebrow text-biolume">{m.k}</h3>
              <p className="relative mt-3 font-[family-name:var(--font-display)] text-[clamp(1rem,1.81vw,1.67rem)] md:mt-8 font-bold leading-[1.15] tracking-tight text-white">
                {m.v}
              </p>
            </div>
          ))}
        </div>
      </section>

      <CtaSection heading={about.cta} body="Ready to grow your brand and dominate the digital ocean?" primary={{ label: "Contact Us", href: "/contact-us/" }} />
      <AnimationController />
    </>
  );
}
