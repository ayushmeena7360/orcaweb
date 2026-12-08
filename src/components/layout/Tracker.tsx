"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const send = (data: object) => {
  const body = JSON.stringify(data);
  if (!navigator.sendBeacon?.("/api/track/", new Blob([body], { type: "application/json" })))
    fetch("/api/track/", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
};

/** Counts a client-logo click in the admin analytics. */
export const trackClientClick = (id: string) => send({ t: "click", id });

/** Sends one anonymous page-view ping per page (no cookies). Skips the admin panel. */
export function Tracker() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    // the first view keeps the real referrer; later ones are in-site navigation
    send({ t: "view", p: pathname, r: first.current ? document.referrer : "internal" });
    first.current = false;
  }, [pathname]);
  return null;
}
