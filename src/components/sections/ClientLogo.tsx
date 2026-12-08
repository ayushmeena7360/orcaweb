"use client";

import type { PublicClient } from "@/lib/clients";
import { trackClientClick } from "@/components/layout/Tracker";

/**
 * One client logo, nothing else (the name is only for screen readers and the image alt).
 * With a link, clicking it opens the client's work: pages on this site in the same tab,
 * other sites in a new tab. Each click is counted in /admin → Dashboard.
 */
export function ClientLogo({ c, copy = false, className = "" }: { c: PublicClient; copy?: boolean; className?: string }) {
  const inner = (
    <>
      <span aria-hidden className="client-logo__ring" />
      <span className="client-logo__plate">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.src} alt={copy ? "" : c.name} loading="lazy" decoding="async" draggable={false} className="client-logo__img" />
      </span>
    </>
  );
  if (!c.url) return <div className={`client-logo client-logo--static ${className}`}>{inner}</div>;
  const internal = c.url.startsWith("/");
  return (
    <a
      href={c.url}
      {...(internal ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      tabIndex={copy ? -1 : undefined}
      aria-label={copy ? undefined : `${c.name}: see our work${internal ? "" : " (opens in a new tab)"}`}
      title={c.name}
      onClick={() => trackClientClick(c.id)}
      className={`client-logo ${className}`}
    >
      {inner}
    </a>
  );
}
