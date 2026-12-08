import raw from "./generated/posts.json";
import type { Block } from "./services";

export type Post = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  published: string;
  /** listing excerpt as shown on /blog/ */
  excerpt: string;
  /** longer summary from the category archive */
  summary: string;
  category: string;
  body: Block[];
};

/** Newest first, the order of the live /blog/ page. All posts are at the site root, e.g. /how-branding-impacts-business-growth/ */
export const posts = raw as Post[];
export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const postPath = (slug: string) => `/${slug}/`;
export const featuredImage = "/brand/blog1.jpg";

export function readingTime(p: Post) {
  const words = p.body.reduce((n, b) => n + ("x" in b ? b.x.split(/\s+/).length : b.rows.flat().join(" ").split(/\s+/).length), 0);
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-IN", { ...opts, timeZone: "Asia/Kolkata" });
}
