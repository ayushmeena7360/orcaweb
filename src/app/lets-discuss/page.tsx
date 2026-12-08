import { AnimationController } from "@/components/layout/AnimationController";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHero } from "@/components/sections/PageHero";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { contact } from "@/content/site";
import { services } from "@/content/services";
import { JsonLd, breadcrumbLd, pageMeta } from "@/lib/seo";
import { ContactChannels } from "@/components/forms/ContactChannels";

export const metadata = pageMeta({
  title: "Let’s Discuss",
  description: contact.discuss.body,
  path: "/lets-discuss/",
  imageAlt: "product marketing",
});

export default function LetsDiscussPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Let’s Discuss", path: "/lets-discuss/" }])} />
      <OceanMorphLazy />
      <PageHero
        eyebrow={contact.discuss.eyebrow}
        title={contact.discuss.heading}
        intro={contact.discuss.body}
        crumbs={[{ name: "Let’s Discuss", href: "/lets-discuss/" }]}
        morph={{ key: "page-discuss", colors: ["#1e3a8a", "#60a5fa", "#bae6fd"] }}
      >
        <p data-reveal="up" data-delay="0.4" className="mt-4 font-[family-name:var(--font-display)] text-base font-semibold text-biolume md:mt-6 md:text-xl">
          {contact.discuss.sub}
        </p>
      </PageHero>
      <section className="pb-[clamp(3rem,10vh,6.5rem)]" aria-label="Schedule a call form">
        <div className="container-x grid gap-8 md:gap-14 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div data-reveal="up" className="glass rounded-[1.5rem] p-5 md:rounded-[2rem] md:p-10">
            <ContactForm source="lets-discuss" serviceOptions={services.map((s) => s.fullTitle)} />
          </div>
          <div data-reveal="up" className="lg:pt-4">
            <ContactChannels />
          </div>
        </div>
      </section>
      <AnimationController />
    </>
  );
}
