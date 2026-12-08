import { AnimationController } from "@/components/layout/AnimationController";
import { PageHero } from "@/components/sections/PageHero";
import { CtaSection } from "@/components/sections/Shared";
import { ServicesShowcase } from "@/components/sections/ServicesShowcase";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { servicePath, services, servicesPage } from "@/content/services";
import { JsonLd, abs, breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Services",
  description:
    "We are a full-service digital agency delivering end-to-end digital solutions under one roof, combining branding, development, advertising, and performance marketing.",
  path: "/services/",
  imageAlt: "digital marketing services indore",
});

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services/" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: servicesPage.listHeading,
          itemListElement: services.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.fullTitle, url: abs(servicePath(s.slug)) })),
        }}
      />
      <OceanMorphLazy />
      <PageHero eyebrow={servicesPage.eyebrow} title={servicesPage.heading} intro={servicesPage.intro} crumbs={[{ name: "Services", href: "/services/" }]} morph={{ key: "orca", colors: ["#0b5a96", "#33c2f0", "#b8f4ff"] }} />

      <section className="relative pb-[clamp(3rem,10vh,6rem)]" aria-labelledby="services-list">
        <div className="container-x">
          <h2 id="services-list" data-split="words" className="mb-5 text-display text-[clamp(1.15rem,2.1vw,2rem)] md:mb-10">
            {servicesPage.listHeading}
          </h2>
          <ServicesShowcase services={services} detailed />
        </div>
      </section>

      <CtaSection heading={servicesPage.ctaHeading} body="Let’s build a brand that people trust, remember, and choose." />
      <AnimationController />
    </>
  );
}
