import Image from "next/image";
import Link from "next/link";
import { LazyScene } from "@/components/three/LazyScene";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { Eyebrow } from "@/components/ui/Section";
import { CertMarquee } from "./CertMarquee";
import { featuredImage, formatDate, postPath, readingTime, type Post } from "@/content/blog";
import type { Block } from "@/content/services";

/* ───────────── Blog card ───────────── */
export function BlogCard({ post, large = false }: { post: Post; index?: number; large?: boolean }) {
  return (
    <article data-stagger-item className="group relative">
      <Link href={postPath(post.slug)} className="block max-md:grid max-md:grid-cols-[7.5rem_minmax(0,1fr)] max-md:items-start max-md:gap-4">
        <div className={`relative overflow-hidden rounded-xl border border-white/[0.07] max-md:aspect-square md:rounded-[1.6rem] ${large ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
          <Image
            src={featuredImage}
            alt={post.title}
            fill
            sizes={large ? "(min-width:1024px) 60vw, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"}
            className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-[1.06]"
          />
          {/* every post uses the live site's one featured image, shown as-is (blue) on every card */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-abyss/80 via-transparent to-transparent" />
          <span className="absolute left-5 top-5 rounded-full max-md:hidden border border-white/15 bg-abyss/60 px-3 py-1.5 text-eyebrow !text-[0.6rem] text-foam backdrop-blur">
            {post.category}
          </span>
          <span className="absolute bottom-5 right-5 grid h-11 w-11 max-md:hidden place-items-center rounded-full bg-white text-abyss opacity-0 transition-all duration-700 ease-[var(--ease-expo)] group-hover:rotate-45 group-hover:opacity-100">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <div className="min-w-0 md:contents">
        <div className="flex items-center gap-2 text-eyebrow !text-[0.56rem] !tracking-[0.14em] text-mist md:mt-5 md:gap-3 md:!text-[0.62rem] md:!tracking-[0.22em]">
          <time dateTime={post.published}>{formatDate(post.published)}</time>
          <span aria-hidden className="h-1 w-1 rounded-full bg-biolume" />
          <span>{readingTime(post)} min read</span>
        </div>
        <h3 className={`mt-1.5 font-[family-name:var(--font-display)] font-bold leading-[1.18] md:mt-3 md:leading-[1.12] tracking-tight text-white transition-colors group-hover:text-biolume ${large ? "text-[clamp(1.2rem,1.81vw,1.67rem)]"   : "text-[0.95rem] md:text-[1.4rem]"}`}>
          {post.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-mist md:mt-3 md:line-clamp-3 md:text-sm">{large ? post.summary || post.excerpt : post.excerpt}</p>
        </div>
      </Link>
    </article>
  );
}

/* ───────────── Closing CTA ───────────── */
export function CtaSection({
  heading = "Ready to Dominate the Digital Ocean?",
  body = "Let’s build a brand that people trust, remember, and choose.",
  primary = { label: "Get Started", href: "/contact-us/" },
}: {
  heading?: string;
  body?: string;
  primary?: { label: string; href: string };
}) {
  return (
    <section className="relative isolate overflow-hidden py-[clamp(3rem,14vh,9rem)] max-md:py-10" aria-labelledby="cta-heading">
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(60%_60%_at_50%_55%,rgba(8,145,178,0.45),transparent_70%)]" />
      <LazyScene variant="cta" className="absolute inset-0 -z-10" />
      <div className="container-x relative text-center">
        <Eyebrow className="justify-center">Let’s build together</Eyebrow>
        <h2 id="cta-heading" data-split="chars" className="mx-auto mt-4 max-w-6xl text-display text-[clamp(1.4rem,3.72vw,3.82rem)] md:mt-8">
          {heading}
        </h2>
        <p data-reveal="up" className="mx-auto mt-4 max-w-xl text-sm text-mist md:mt-8 md:text-lg">
          {body}
        </p>
        <div data-reveal="up" data-delay="0.15" className="mt-7 flex flex-wrap justify-center gap-2.5 md:mt-12 md:gap-3">
          <MagneticButton href={primary.href} className="md:!px-9 md:!py-5 md:text-base">
            {primary.label} <Arrow />
          </MagneticButton>
          <MagneticButton href="/lets-discuss/" variant="ghost" className="md:!px-9 md:!py-5 md:text-base">
            Schedule a call
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}

/* ───────────── Core values (client component: tracks the current value) ───────────── */
export { ValuesStack } from "./ValuesStack";

/* ───────────── Certifications ───────────── */
export function Certifications({ index = "04" }: { index?: string }) {
  return (
    <section className="relative py-[clamp(2.5rem,10vh,6rem)] max-md:py-10" aria-labelledby="cert-heading">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <Eyebrow index={index}>We Are Certified</Eyebrow>
            <h2 id="cert-heading" data-split="words" className="mt-4 max-w-3xl text-display text-[clamp(1.15rem,2.33vw,2.16rem)] md:mt-6">
              Your Certified & Trusted Digital Partner
            </h2>
          </div>
        </div>
      </div>
      <CertMarquee />
    </section>
  );
}

/* ───────────── Rich text renderer for crawled content blocks ───────────── */
export function Blocks({ blocks }: { blocks: Block[] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: number) => {
    if (list.length) {
      out.push(
        <ul key={`ul-${key}`}>
          {list.map((x, j) => (
            <li key={j}>{x}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  blocks.forEach((b, i) => {
    if (b.t === "li") {
      list.push(b.x);
      return;
    }
    flush(i);
    if (b.t === "table") {
      const [head, ...rows] = b.rows;
      out.push(
        <div key={i} className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-sea/15 text-white">
              <tr>
                {head.map((h) => (
                  <th key={h} scope="col" className="px-5 py-4 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={k} className="border-t border-white/10">
                  {r.map((c, m) => (
                    <td key={m} className="px-5 py-3.5">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (b.t === "h2") out.push(<h2 key={i}>{b.x}</h2>);
    else if (b.t === "h3") out.push(<h3 key={i}>{b.x}</h3>);
    else out.push(<p key={i}>{b.x}</p>);
  });
  flush(blocks.length);
  return <>{out}</>;
}
