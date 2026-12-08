import type { MetadataRoute } from "next";
import { posts, postPath } from "@/content/blog";
import { servicePath, services } from "@/content/services";
import { abs } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { site } = await getSettings();
  const pages = [
    { path: "/", priority: 1 },
    { path: "/about/", priority: 0.8 },
    { path: "/services/", priority: 0.9 },
    ...(site.clientsPage ? [{ path: "/our-clients/", priority: 0.7 }] : []),
    { path: "/blog/", priority: 0.7 },
    { path: "/contact-us/", priority: 0.8 },
    { path: "/lets-discuss/", priority: 0.6 },
    { path: "/privacy-policy/", priority: 0.2 },
  ];
  return [
    ...pages.map((p) => ({ url: abs(p.path), changeFrequency: "monthly" as const, priority: p.priority })),
    ...services.map((s) => ({ url: abs(servicePath(s.slug)), lastModified: s.modified || undefined, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: abs(postPath(p.slug)), lastModified: p.published, changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
}
