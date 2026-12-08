import { AnimationController } from "@/components/layout/AnimationController";
import { PageHero } from "@/components/sections/PageHero";
import { OceanMorphLazy } from "@/components/three/LazyScene";
import privacy from "@/content/generated/privacy.json";
import { JsonLd, breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy Policy",
  description: "How ORCAWEB DIGITAL collects, uses, and protects information, plus our terms & conditions.",
  path: "/privacy-policy/",
});

/** Renders the live policy text verbatim; emoji-led lines are section headings. */
export default function PrivacyPage() {
  const lines = (privacy.lines as string[]).filter((l) => !l.startsWith("**[H2]** Privacy Policy"));
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Privacy Policy", path: "/privacy-policy/" }])} />
      <OceanMorphLazy />
      <PageHero eyebrow="Legal" title="Privacy Policy" crumbs={[{ name: "Privacy Policy", href: "/privacy-policy/" }]} morph={{ key: "page-privacy", colors: ["#164e63", "#67e8f9", "#93c5fd"] }} />
      <section className="pb-28">
        <div className="container-x">
          <div className="prose-orca max-w-3xl">
            {lines.map((l, i) => {
              if (/^(🔒|📜)/u.test(l)) return <h2 key={i}>{l.replace(/^(🔒|📜)\s*/u, "")}</h2>;
              if (l.startsWith("Last Updated")) return <p key={i} className="text-eyebrow !text-biolume">{l}</p>;
              const mail = l.match(/^📧\s*(\S+@\S+)/u);
              if (mail) return <p key={i}>📧 <a href={`mailto:${mail[1]}`}>{mail[1]}</a></p>;
              const tel = l.match(/^📞\s*(\d+)/u);
              if (tel) return <p key={i}>📞 <a href={`tel:+91${tel[1]}`}>{tel[1]}</a></p>;
              return <p key={i}>{l.replace(/^\*\*\[H\d\]\*\*\s*/, "")}</p>;
            })}
          </div>
        </div>
      </section>
      <AnimationController />
    </>
  );
}
