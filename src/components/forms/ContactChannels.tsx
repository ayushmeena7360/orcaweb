import { getSettings } from "@/lib/settings";
import { phoneHref, whatsappHref } from "@/lib/settings-shared";

export async function ContactChannels() {
  const { contact } = await getSettings();
  const items = [
    ...contact.emails.map((e) => ({ k: "Email Address", v: e, href: `mailto:${e}` })),
    ...contact.phones.map((p) => ({ k: "Telephone", v: p, href: phoneHref(p) })),
    ...(contact.whatsapp ? [{ k: "WhatsApp", v: "Chat with us", href: whatsappHref(contact.whatsapp) }] : []),
  ];
  return (
    <ul className="grid gap-2 md:gap-3">
      {items.map((it) => (
        <li key={it.v}>
          <a
            href={it.href}
            {...(it.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5 transition md:px-6 md:py-5-[border-color,background-color] duration-500 hover:border-biolume/50 hover:bg-sea/[0.06]"
          >
            <span>
              <span className="text-eyebrow block !text-[0.62rem] text-mist">{it.k}</span>
              <span className="mt-1 block text-sm text-white md:mt-1.5 md:text-lg">{it.v}</span>
            </span>
            <span aria-hidden className="text-biolume transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1">
              ↗
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
