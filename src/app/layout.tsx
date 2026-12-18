import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope, Outfit } from "next/font/google";
import "./globals.css";
import { Cursor } from "@/components/layout/Cursor";
import { Footer, WhatsAppFab } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { OceanBackdrop } from "@/components/layout/OceanBackdrop";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Tracker } from "@/components/layout/Tracker";
import { JsonLd, organizationLd, websiteLd } from "@/lib/seo";
import { site } from "@/content/site";
import { getSettings } from "@/lib/settings/settings";
import { posts } from "@/content/blog";

const outfit = Outfit({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-outfit", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-manrope", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "OrcaWeb Digital — Dominate the Digital Ocean", template: "%s - Orcaweb Digital" },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: "Orcaweb Digital",
    locale: "en_IN",
    images: [{ url: "/brand/logo-.png", width: 600, height: 200, alt: "digital marketing agency" }],
  },
  twitter: { card: "summary_large_image", site: "@ORCAWEBDIGITAL" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  // Search Console / Bing Webmaster ownership tags — set the codes in the hosting env (see README)
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  formatDetection: { telephone: false, email: false, address: false },
  category: "Digital Marketing",
};

export const viewport: Viewport = {
  themeColor: "#020910",
  colorScheme: "dark",
};

// Adds .js-anim before first paint only when motion is allowed, so reveal targets never
// flash. Failsafe: if the animation controller hasn't booted in 1.5s, show everything, so a
// slow bundle or font load can never leave the page blank for long.
// .no-intro skips the dive-in splash after the first full page load of a visit.
const bootScript = `(function(){try{var d=document.documentElement;if(sessionStorage.getItem('orca-intro'))d.classList.add('no-intro');else sessionStorage.setItem('orca-intro','1');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('js-anim');setTimeout(function(){if(!window.__orcaAnim)d.classList.remove('js-anim')},1500)}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { contact, site: siteSettings } = await getSettings();
  return (
    <html lang="en-IN" className={`${outfit.variable} ${manrope.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="grain min-h-svh antialiased">
        <JsonLd data={organizationLd(contact)} />
        <JsonLd data={websiteLd()} />
        {/* first-load dive-in: pure CSS, fades itself out, never blocks input */}
        <div aria-hidden className="orca-intro">
          <span className="orca-intro__ring" />
          <span className="orca-intro__ring orca-intro__ring--2" />
          <span className="orca-intro__word">ORCAWEB DIGITAL</span>
        </div>
        <OceanBackdrop />
        <SmoothScroll>
          <Nav postSlugs={posts.map((p) => p.slug)} email={contact.emails[0]} phone={contact.phones[0]} showClients={siteSettings.clientsPage} />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
          <WhatsAppFab />
          <Cursor />
          <Tracker />
        </SmoothScroll>
      </body>
    </html>
  );
}
