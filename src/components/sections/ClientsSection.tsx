import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicClients } from "@/lib/clients";
import { getSettings } from "@/lib/settings";
import { ClientMarquee } from "./ClientMarquee";

/**
 * “Our Clients”: logos managed from /admin. Renders nothing until at least one is shown.
 * Streamed per request (the rest of the page stays static) so it always reflects the data
 * on the live server, never a build-time snapshot; the read itself is cached in memory.
 */
export function ClientsSection({ index }: { index?: string }) {
  return (
    <Suspense fallback={null}>
      <Clients index={index} />
    </Suspense>
  );
}

async function Clients({ index }: { index?: string }) {
  await connection();
  const [clients, { site }] = await Promise.all([getPublicClients(), getSettings()]);
  if (!clients.length) return null;
  return (
    <section id="our-clients" className="relative scroll-mt-24 overflow-hidden py-[clamp(2.5rem,10vh,6rem)] max-md:py-10" aria-labelledby="clients-heading">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[30vw] w-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-marine/15 blur-[110px]" />
      <ClientMarquee clients={clients} index={index} allHref={site.clientsPage ? "/our-clients/" : undefined} />
    </section>
  );
}
