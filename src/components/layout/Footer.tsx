import Link from "next/link";
import { navItems, site } from "@/content/site";
import { getSettings } from "@/lib/settings";
import { phoneHref, whatsappHref } from "@/lib/settings-shared";
import { Logo } from "@/components/ui/Logo";

export async function Footer() {
  const { contact, site: siteSettings } = await getSettings();
  const nav = navItems(siteSettings.clientsPage);
  return (
    <footer data-site-chrome className="relative isolate overflow-hidden border-t border-white/[0.06] bg-[linear-gradient(180deg,#020910,#03111c)] pt-12 md:pt-24">
      <div aria-hidden className="absolute -bottom-40 left-1/2 -z-10 h-[420px] w-[80vw] -translate-x-1/2 rounded-full bg-marine/25 blur-[120px]" />
      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-9 pb-10 md:gap-14 md:pb-16 lg:grid-cols-[1.4fr_1fr_1.2fr]">
        <div className="col-span-2 space-y-4 md:space-y-6 lg:col-span-1">
          <Logo priority={false} />
          <p className="max-w-xs text-xs leading-relaxed text-mist md:text-sm">
            <span className="block font-semibold text-foam">Dominate the Digital Ocean</span>
            {contact.footerBlurb}
          </p>
          <ul className="flex flex-wrap gap-2">
            {contact.socials.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-full border border-white/10 px-3 py-1.5 text-[0.7rem] text-mist md:px-4 md:py-2 md:text-xs transition-colors hover:border-biolume hover:text-white"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Quick links" className="col-span-2 md:col-span-1">
          <h2 className="text-eyebrow mb-4 text-biolume md:mb-6">Quick Links</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[0.82rem] md:grid-cols-1 md:gap-y-3 md:text-sm">
            {[...nav, { label: "Let’s Discuss", href: "/lets-discuss/" }, { label: "Privacy Policy", href: "/privacy-policy/" }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="link-underline text-foam/80 hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 md:col-span-1">
          <h2 className="text-eyebrow mb-4 text-biolume md:mb-6">Stay Tuned With Us</h2>
          <ul className="space-y-2.5 md:space-y-4">
            {contact.emails.map((e) => (
              <li key={e}>
                <a href={`mailto:${e}`} className="link-underline text-sm text-foam hover:text-white md:text-lg">
                  {e}
                </a>
              </li>
            ))}
            {contact.phones.map((p) => (
              <li key={p}>
                <a href={phoneHref(p)} className="link-underline text-sm text-foam hover:text-white md:text-lg">
                  {p}
                </a>
              </li>
            ))}
            {contact.whatsapp && (
              <li>
                <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="link-underline text-xs text-mist hover:text-white md:text-sm">
                  Chat on WhatsApp
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div aria-hidden className="container-x select-none overflow-hidden">
        <p className="text-display translate-y-[18%] whitespace-nowrap text-center text-[clamp(3rem,15.5vw,16rem)] leading-none text-transparent [-webkit-text-stroke:1px_rgba(103,232,249,0.28)]">
          ORCAWEB
        </p>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-[0.7rem] text-haze md:flex-row md:py-6 md:text-xs">
          <p>© ORCAWEB DIGITAL. All Rights Reserved</p>
          <p className="text-eyebrow !text-[0.62rem]">{site.tagline}</p>
        </div>
      </div>
    </footer>
  );
}

/** Floating WhatsApp button (present on every page of the live site). */
export async function WhatsAppFab() {
  const { contact } = await getSettings();
  if (!contact.whatsapp) return null;
  return (
    <a
      data-site-chrome
      href={whatsappHref(contact.whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ORCAWEB DIGITAL on WhatsApp"
      className="fixed bottom-4 right-4 z-40 grid h-12 w-12 md:bottom-5 md:right-5 md:h-14 md:w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_40px_-8px_rgba(37,211,102,0.7)] transition-transform duration-500 hover:scale-110"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 md:h-7 md:w-7" fill="currentColor" aria-hidden>
        <path d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.6 4.1 1.6 5.9L0 24l6.4-1.7a11.9 11.9 0 0 0 5.6 1.4h.1c6.5 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.3ZM12 21.7c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.8 1 1-3.7-.2-.4a9.8 9.8 0 0 1-1.5-5.2c0-5.4 4.4-9.8 9.9-9.8 2.6 0 5.1 1 7 2.9a9.7 9.7 0 0 1 2.9 7c0 5.4-4.5 9.8-9.9 9.8Zm5.4-7.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5.3-.5v-.5c0-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z" />
      </svg>
    </a>
  );
}
