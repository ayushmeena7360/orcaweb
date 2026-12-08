import type { ShapeName } from "@/components/three/shapes";
import raw from "./generated/services.json";

export type Block =
  | { t: "p" | "h2" | "h3" | "li"; x: string }
  | { t: "table"; rows: string[][] };

type CategoryKey = "performance" | "build" | "creative" | "search" | "broadcast";

/**
 * Visual identities. Each category gets its own particle form + palette, so the
 * 15 services read as five distinct worlds instead of one grid of cards.
 */
export const categories: Record<CategoryKey, { name: string; shape: ShapeName; colors: [string, string, string]; motto: string }> = {
  performance: { name: "Performance & Social", shape: "knot", colors: ["#0e7490", "#22d3ee", "#a5f3fc"], motto: "Attention, engineered into action." },
  build: { name: "Build & Technology", shape: "lattice", colors: ["#1e3a8a", "#60a5fa", "#bae6fd"], motto: "Structures built for speed and scale." },
  creative: { name: "Brand & Creative", shape: "blob", colors: ["#0f766e", "#2dd4bf", "#fda4af"], motto: "Identity with a pulse." },
  search: { name: "Search & Visibility", shape: "rings", colors: ["#075985", "#38bdf8", "#e0f2fe"], motto: "Orbit closer to the top." },
  broadcast: { name: "Broadcast Media", shape: "screens", colors: ["#164e63", "#67e8f9", "#93c5fd"], motto: "Every screen, one story." },
};

/** Card titles and one-line descriptions — verbatim from the live /services/ page. */
const meta: Record<string, { name: string; short: string; category: CategoryKey }> = {
  "social-media-marketing": {
    name: "Social Media Marketing",
    short: "Build awareness, engagement, and loyalty through strategy-led social media marketing that keeps your brand visible and relevant.",
    category: "performance",
  },
  "meta-advertising-facebook-instagram-ads": {
    name: "Meta Advertising",
    short: "Drive leads, sales, and visibility with performance-focused advertising across Facebook and Instagram using precise targeting and creative optimization.",
    category: "performance",
  },
  "google-advertising-search-display-youtube-ads": {
    name: "Google Advertising",
    short: "Capture high-intent demand and drive conversions with ROI-focused advertising across Google Search, Display, and YouTube.",
    category: "performance",
  },
  "website-design-development": {
    name: "Website Design & Development",
    short: "Create fast, user-friendly, and conversion-ready websites built for performance, usability, and long-term growth.",
    category: "build",
  },
  "app-development": {
    name: "App Development",
    short: "Build scalable, high-performing mobile apps designed for seamless user experience and long-term growth.",
    category: "build",
  },
  "search-engine-optimization-seo": {
    name: "Search Engine Optimization (SEO)",
    short: "Help your brand rank higher on Google with SEO focused on trust, traffic, and growth.",
    category: "search",
  },
  "graphics-designing": {
    name: "Graphics Designing",
    short: "Design clean, eye-catching visuals that represent your brand and connect with your audience.",
    category: "creative",
  },
  "branding-visual-identity": {
    name: "Branding & Visual Identity",
    short: "Build a strong and consistent brand identity that people recognize and trust.",
    category: "creative",
  },
  "influencer-marketing": {
    name: "Influencer Marketing",
    short: "Connect your brand with the right creators to build trust, awareness, and engagement.",
    category: "performance",
  },
  "content-marketing-strategy": {
    name: "Content Marketing & Strategy",
    short: "Create strategic content that attracts attention, builds trust, and drives meaningful engagement.",
    category: "creative",
  },
  "lead-generation": {
    name: "Lead Generation",
    short: "Generate high-quality leads through targeted, performance-driven strategies that support real business growth.",
    category: "performance",
  },
  "e-commerce-solutions": {
    name: "E-Commerce Solutions",
    short: "Scale your product sales with high-performing e-commerce experiences and marketplace visibility.",
    category: "build",
  },
  "ott-advertising": {
    name: "OTT Advertising",
    short: "Reach large audiences with high-impact video ads across OTT and connected TV platforms.",
    category: "broadcast",
  },
  "television-advertising": {
    name: "Television Advertising",
    short: "Build mass brand visibility and trust through strategic advertising on regional and national TV networks.",
    category: "broadcast",
  },
  "ai-tools-digital-enhancement": {
    name: "AI Tools & Digital Enhancement",
    short: "Use smart AI tools to improve digital performance, creativity, and audience engagement.",
    category: "build",
  },
};

export type Service = {
  slug: string;
  /** short card title, e.g. "Meta Advertising" */
  title: string;
  /** full page title, e.g. "Meta Advertising (Facebook & Instagram Ads)" */
  fullTitle: string;
  short: string;
  category: CategoryKey;
  metaTitle: string;
  description: string;
  published: string;
  modified: string;
  body: Block[];
  ctaLead: string;
  ctaHeading: string;
};

type Raw = Omit<Service, "title" | "fullTitle" | "short" | "category"> & { title: string; ogAlt: string };

// keep the order used on the live /services/ page
export const services: Service[] = Object.keys(meta).map((slug) => {
  const r = (raw as Raw[]).find((s) => s.slug === slug);
  if (!r) throw new Error(`Missing crawled content for service ${slug}`);
  const m = meta[slug];
  return { ...r, title: m.name, fullTitle: r.title, short: m.short, category: m.category };
});

export const getService = (slug: string) => services.find((s) => s.slug === slug);
export const servicePath = (slug: string) => `/services/${slug}/`;

export const servicesPage = {
  eyebrow: "What We Offer",
  heading: "Everything Your Brand Needs to Grow Digitally",
  listHeading: "Our Services List",
  intro:
    "We are a full-service digital agency delivering end-to-end digital solutions under one roof, combining branding, development, advertising, and performance marketing to help brands grow faster, smarter, and stronger in the digital world.",
  // live page's closing body text was Lorem ipsum; only the real heading is kept
  ctaHeading: "Let our digital marketing experts build strategies that accelerate your brand’s growth.",
};
