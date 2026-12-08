import { home, site } from "@/content/site";

/**
 * Website settings editable from /admin. The values in src/content/site.ts are the
 * defaults; the admin panel saves overrides (per group) to <DATA_DIR>/settings.json.
 * This file holds only types, defaults and helpers, so the admin UI can import it too.
 */
export type Social = { label: string; href: string };

export type ContactSettings = {
  emails: string[];
  phones: string[];
  /** WhatsApp number, digits only with country code, e.g. 917354477544 */
  whatsapp: string;
  footerBlurb: string;
  socials: Social[];
};

export type HomeSettings = {
  heroLine: string;
  whoHeading: string;
  whoLead: string;
  whoBody: string[];
  builtHeading: string;
  builtBody: string;
  servicesIntro: string;
  whyHeading: string;
  whyPoints: string[];
  processHeading: string;
  valuesIntro: string;
  blogHeading: string;
  ctaHeading: string;
  ctaBody: string;
};

export const SECTIONS = [
  { key: "intro", label: "Who We Are" },
  { key: "services", label: "Our Services" },
  { key: "why", label: "Why Choose Us" },
  { key: "certifications", label: "Certifications" },
  { key: "process", label: "Our Process" },
  { key: "clients", label: "Our Clients" },
  { key: "values", label: "Philosophy & Core Values" },
  { key: "blog", label: "Blog" },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];
export type SectionSettings = Record<SectionKey, boolean>;

export type SiteSettings = {
  /** the separate /our-clients/ page (and its menu link) */
  clientsPage: boolean;
  /** inboxes that receive contact-form enquiries */
  enquiryEmails: string[];
};

export type Settings = { contact: ContactSettings; home: HomeSettings; sections: SectionSettings; site: SiteSettings };
export type SettingsGroup = keyof Settings;

export const DEFAULT_SETTINGS: Settings = {
  contact: {
    emails: [...site.emails],
    phones: [...site.phones],
    whatsapp: site.whatsapp.replace(/\D/g, ""),
    footerBlurb: site.footerBlurb,
    socials: site.socials.map((s) => ({ ...s })),
  },
  home: {
    heroLine: home.heroLine,
    whoHeading: home.whoWeAre.heading,
    whoLead: home.whoWeAre.lead,
    whoBody: [...home.whoWeAre.body],
    builtHeading: home.builtToLead.heading,
    builtBody: home.builtToLead.body,
    servicesIntro: home.servicesIntro,
    whyHeading: home.why.heading,
    whyPoints: [...home.why.points],
    processHeading: home.processHeading,
    valuesIntro: home.valuesIntro,
    blogHeading: home.blogHeading,
    ctaHeading: home.cta.heading,
    ctaBody: home.cta.body,
  },
  sections: Object.fromEntries(SECTIONS.map((s) => [s.key, true])) as SectionSettings,
  site: { clientsPage: true, enquiryEmails: ["orcawebdigital@gmail.com"] },
};

export const phoneHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const whatsappHref = (digits: string) => `https://wa.me/${digits}`;
