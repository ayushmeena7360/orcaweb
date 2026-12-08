import type { Metadata } from "next";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="relative isolate grid min-h-[90svh] place-items-center overflow-hidden pt-[var(--nav-h)]">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(8,145,178,0.35),transparent_70%)]" />
      <div className="container-x text-center">
        <p className="text-eyebrow text-biolume">Error 404</p>
        <h1 className="mt-6 text-display text-[clamp(1.92rem,5.58vw,4.95rem)]">Lost at sea</h1>
        <p className="mx-auto mt-6 max-w-md text-lg text-mist">This page has drifted out of reach. Let&apos;s get you back to familiar waters.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <MagneticButton href="/">Back to home <Arrow /></MagneticButton>
          <MagneticButton href="/contact-us/" variant="ghost">Contact us</MagneticButton>
        </div>
      </div>
    </section>
  );
}
