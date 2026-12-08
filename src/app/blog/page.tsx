import { AnimationController } from "@/components/layout/AnimationController";
import { PageHero } from "@/components/sections/PageHero";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import { BlogCard, CtaSection } from "@/components/sections/Shared";
import { posts } from "@/content/blog";
import { JsonLd, abs, breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Blog",
  description: "Marketing insights from ORCAWEB DIGITAL — latest updates and insights to dominate the digital space.",
  path: "/blog/",
  image: "/brand/blog1.jpg",
  imageAlt: "ORCAWEB DIGITAL blog",
});

export default function BlogIndex() {
  const [lead, ...rest] = posts;
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog/" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "ORCAWEB DIGITAL Blog",
          url: abs("/blog/"),
          blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: abs(`/${p.slug}/`), datePublished: p.published })),
        }}
      />
      <OceanMorphLazy />
      <PageHero
        eyebrow="Marketing Insights"
        title="Latest updates and insights"
        intro="Latest updates and insights to dominate the digital space."
        crumbs={[{ name: "Blog", href: "/blog/" }]}
        morph={{ key: "page-blog", colors: ["#075985", "#38bdf8", "#e0f2fe"] }}
      />

      <section className="pb-[clamp(3rem,10vh,6rem)]" aria-label="Articles">
        <div className="container-x">
          <div data-stagger className="grid items-end gap-10 border-b border-white/[0.06] pb-8 md:pb-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <BlogCard post={lead} large />
            <div data-stagger-item className="hidden space-y-6 lg:block">
              <p className="text-eyebrow text-biolume">Featured</p>
              <p className="text-lg leading-relaxed text-mist">{lead.summary}</p>
            </div>
          </div>
          <div data-stagger className="mt-8 grid gap-x-8 gap-y-4 md:mt-16 md:grid-cols-2 md:gap-y-16 lg:grid-cols-3">
            {rest.map((p, i) => (
              <BlogCard key={p.slug} post={p} index={i + 1} />
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
      <AnimationController />
    </>
  );
}
