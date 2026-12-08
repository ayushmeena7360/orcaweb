import type { Metadata } from "next";
import { founder, site } from "@/content/site";
import type { ContactSettings } from "@/lib/settings-shared";
import { servicePath, services } from "@/content/services";

export const abs = (path: string) => new URL(path, site.url).toString();

/** Page metadata with canonical + Open Graph kept in sync. */
export function pageMeta({
  title,
  description,
  path,
  image = "/brand/logo-.png",
  imageAlt = "digital marketing agency",
  type = "website",
  publishedTime,
  absoluteTitle,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  publishedTime?: string;
  absoluteTitle?: boolean;
}): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: absoluteTitle ? title : `${title} - Orcaweb Digital`,
      description,
      url: path,
      type,
      ...(publishedTime ? { publishedTime } : {}),
      images: [{ url: image, alt: imageAlt }],
    },
    twitter: { title, description, images: [image] },
  };
}

export function organizationLd(contact: ContactSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": abs("/#organization"),
    name: site.name,
    alternateName: "Orcaweb Digital",
    slogan: "Dominate the Digital Ocean",
    url: site.url,
    logo: abs("/brand/cropped-favicon.png"),
    image: abs("/brand/logo-.png"),
    description: site.description,
    email: contact.emails[0],
    telephone: contact.phones[0]?.replace(/[^\d+]/g, ""),
    address: { "@type": "PostalAddress", addressLocality: site.locality, addressRegion: site.region, addressCountry: site.country },
    areaServed: ["IN", "Worldwide"],
    founder: { "@type": "Person", name: founder.name, jobTitle: "Founder & CEO", sameAs: founder.links.map((l) => l.href) },
    sameAs: contact.socials.map((s) => s.href),
    knowsAbout: ["Digital marketing", "Social media marketing", "Performance marketing", "SEO", "Website development", "Branding"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Digital Marketing Services",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.fullTitle, url: abs(servicePath(s.slug)), description: s.short },
      })),
    },
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": abs("/#website"),
    name: site.name,
    alternateName: ["Orcaweb Digital", "OrcaWeb Digital"],
    url: site.url,
    inLanguage: "en-IN",
    publisher: { "@id": abs("/#organization") },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
