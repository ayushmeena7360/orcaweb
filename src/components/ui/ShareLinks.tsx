"use client";

import { useState } from "react";

/** "Share Post" from the live site: intent links (no third-party scripts) + copy link. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "X", href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
  ];
  return (
    <div className="rounded-[1.5rem] border border-white/[0.08] p-6">
      <p className="text-eyebrow text-biolume">Share Post</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-full border border-white/12 px-3.5 py-2 text-xs text-foam/85 transition-colors hover:border-biolume hover:text-white"
            >
              {l.label}
            </a>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                /* clipboard blocked — no-op */
              }
            }}
            className="inline-flex rounded-full border border-white/12 px-3.5 py-2 text-xs text-foam/85 transition-colors hover:border-biolume hover:text-white"
          >
            <span aria-live="polite">{copied ? "Copied ✓" : "Copy link"}</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
