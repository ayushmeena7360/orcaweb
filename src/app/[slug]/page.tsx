import { AnimationController } from "@/components/layout/AnimationController";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReadingProgress } from "@/components/ui/ReadingProgress";
import { ShareLinks } from "@/components/ui/ShareLinks";
import { BlogCard, Blocks, CtaSection } from "@/components/sections/Shared";
import { featuredImage, formatDate, getPost, postPath, posts, readingTime } from "@/content/blog";
import { JsonLd, abs, breadcrumbLd, pageMeta } from "@/lib/seo";

/** Blog posts keep the live site's root-level URLs, e.g. /how-branding-impacts-business-growth/ */
export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

// Every slug is prerendered by generateStaticParams; the whole page depends on it, so there is no
// shared shell worth prefetching. Allow the segment to block on client navigation.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  return pageMeta({
    title: p.title,
    description: p.description,
    path: postPath(p.slug),
    image: featuredImage,
    imageAlt: p.title,
    type: "article",
    publishedTime: p.published,
  });
}

export default async function PostPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const idx = posts.findIndex((p) => p.slug === post.slug);
  const more = [posts[(idx + 1) % posts.length], posts[(idx + 2) % posts.length], posts[(idx + 3) % posts.length]];
  const headings = post.body.filter((b) => b.t === "h2" && "x" in b).map((b) => ("x" in b ? b.x : ""));

  return (
    <>
      <ReadingProgress />
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog/" },
          { name: post.title, path: postPath(post.slug) },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.published,
          dateModified: post.published,
          image: abs(featuredImage),
          articleSection: post.category,
          mainEntityOfPage: abs(postPath(post.slug)),
          author: { "@id": abs("/#organization") },
          publisher: { "@id": abs("/#organization") },
        }}
      />

      <article>
        <header className="relative isolate overflow-hidden pb-8 pt-[calc(var(--nav-h)+clamp(2rem,9vh,6rem))] md:pb-14">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_70%_0%,rgba(8,145,178,0.32),transparent_70%)]" />
          <div className="container-x max-w-5xl">
            <nav aria-label="Breadcrumb" data-reveal="fade" className="text-eyebrow mb-5 text-mist md:mb-10">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-white">Home</Link>
                </li>
                <li aria-hidden className="text-biolume">/</li>
                <li>
                  <Link href="/blog/" className="hover:text-white">Blog</Link>
                </li>
              </ol>
            </nav>
            <div data-reveal="fade" className="text-eyebrow flex flex-wrap items-center gap-3 text-mist">
              <span className="rounded-full border border-biolume/40 px-3 py-1.5 text-biolume">{post.category}</span>
              <time dateTime={post.published}>{formatDate(post.published)}</time>
              <span aria-hidden className="h-1 w-1 rounded-full bg-biolume" />
              <span>{readingTime(post)} min read</span>
            </div>
            <h1 data-split="words" data-split-now className="mt-5 md:mt-8 font-[family-name:var(--font-display)] text-[clamp(1.3rem,2.51vw,2.25rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white">
              {post.title}
            </h1>
          </div>
          <div className="container-x mt-8 max-w-6xl md:mt-14">
            <div data-reveal="clip" className="relative aspect-[16/8] overflow-hidden rounded-[1.2rem] md:rounded-[2rem] border border-white/10">
              <Image src={featuredImage} alt={post.title} fill priority sizes="(min-width:1280px) 1150px, 100vw" className="object-cover" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-abyss/70 via-transparent to-sea/10" />
            </div>
          </div>
        </header>

        <div className="container-x grid max-w-6xl gap-10 pb-12 md:gap-14 md:pb-24 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="prose-orca max-w-3xl">
            <Blocks blocks={post.body} />
          </div>
          <aside className="space-y-8 lg:sticky lg:top-[calc(var(--nav-h)+2rem)] lg:self-start">
            {headings.length > 2 && (
              <nav aria-label="In this article" className="rounded-[1.5rem] border border-white/[0.08] p-6">
                <p className="text-eyebrow text-biolume">In this article</p>
                <ol className="mt-4 space-y-2.5 text-sm text-mist">
                  {headings.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ol>
              </nav>
            )}
            <ShareLinks url={abs(postPath(post.slug))} title={post.title} />
          </aside>
        </div>
      </article>

      <section className="border-t border-white/[0.06] py-[clamp(3rem,10vh,6rem)] max-md:py-10" aria-labelledby="more-heading">
        <div className="container-x">
          <h2 id="more-heading" data-split="words" className="text-display text-[clamp(1.3rem,2.05vw,1.8rem)]">
            Most Popular Posts
          </h2>
          <div data-stagger className="mt-6 grid gap-4 md:mt-14 md:grid-cols-2 md:gap-10 lg:grid-cols-3">
            {more.map((p, i) => (
              <BlogCard key={p.slug} post={p} index={i + idx + 1} />
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
      <AnimationController />
    </>
  );
}
