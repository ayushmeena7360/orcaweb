import { AnimationController } from "@/components/layout/AnimationController";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHero } from "@/components/sections/PageHero";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { Eyebrow, Glow } from "@/components/ui/Section";
import { contact } from "@/content/site";
import { ContactChannels } from "@/components/forms/ContactChannels";
import { JsonLd, breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact Us",
  description: contact.metaDescription,
  path: "/contact-us/",
  imageAlt: "digital marketing indore",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Contact Us", path: "/contact-us/" }])} />
      <OceanMorphLazy />
      <PageHero
        eyebrow="Contact Us"
        title={contact.heading}
        intro={contact.metaDescription}
        crumbs={[{ name: "Contact Us", href: "/contact-us/" }]}
        morph={{ key: "page-contact", colors: ["#0e7490", "#22d3ee", "#a5f3fc"] }}
      />

      <section className="relative pb-[clamp(3rem,10vh,6.5rem)]" aria-labelledby="form-heading">
        <Glow className="right-0 top-0 h-[40vw] w-[40vw] bg-marine/20" />
        <div className="container-x grid gap-8 md:gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <div data-reveal="up" className="glass rounded-[1.5rem] p-5 md:rounded-[2rem] md:p-10">
            <h2 id="form-heading" className="font-[family-name:var(--font-display)] text-xl font-bold text-white md:text-3xl">
              {contact.formIntro}
            </h2>
            <div className="mt-5 md:mt-8">
              <ContactForm source="contact" />
            </div>
          </div>
          <div>
            <Eyebrow>{contact.direct.eyebrow}</Eyebrow>
            <h2 data-split="words" className="mt-4 text-display text-[clamp(1.15rem,2.05vw,1.89rem)] md:mt-6">
              {contact.direct.heading}
            </h2>
            <p data-reveal="up" className="mt-3 text-sm leading-relaxed text-mist md:mt-6 md:text-base">
              {contact.direct.body}
            </p>
            <div data-reveal="up" className="mt-6 md:mt-10">
              <ContactChannels />
            </div>
          </div>
        </div>
      </section>
      <AnimationController />
    </>
  );
}
